import Foundation

struct SSHReading: Codable {
    let at: Date
    let milliseconds: Int?
    let startsRun: Bool

    var reachable: Bool { milliseconds != nil }
}

struct SSHStats {
    let readings: [SSHReading]
    let outages: Int
    let downSeconds: Int
    let average: Int?
    let successRate: Double?
    let minutes: [Bool?]

    init(_ samples: [SSHReading], now: Date) {
        let recent = samples.filter { (0..<86400).contains(now.timeIntervalSince($0.at)) }
        readings = recent
        let successes = recent.compactMap(\.milliseconds)
        average = successes.isEmpty ? nil : Int((Double(successes.reduce(0, +)) / Double(successes.count)).rounded())
        successRate = recent.isEmpty ? nil : 100 * Double(successes.count) / Double(recent.count)

        var count = 0
        var seconds: TimeInterval = 0
        var buckets = [Bool?](repeating: nil, count: 60)
        var previous: SSHReading?
        for sample in recent {
            // Unknown time (sleep, relaunch, pause or a missed cycle) has no inferred state.
            if let last = previous, !sample.startsRun {
                let gap = sample.at.timeIntervalSince(last.at)
                if gap > 0 && gap <= 45 {
                    if last.reachable && !sample.reachable { count += 1 }
                    if !last.reachable { seconds += gap }
                }
            }
            previous = sample
            let i = 59 - Int(now.timeIntervalSince(sample.at) / 60)
            if i >= 0 { buckets[i] = (buckets[i] ?? true) && sample.reachable }
        }
        minutes = buckets
        outages = count
        downSeconds = Int(seconds.rounded())
    }
}


struct TailProbe {
    let route: String
    let ms: Double

    static func target(_ raw: String?) -> String? {
        guard let value = raw?.lowercased(), !value.isEmpty else { return nil }
        if value.hasSuffix(".ts.net"), value.count <= 253,
           value.range(of: #"^[a-z0-9][a-z0-9.-]*\.ts\.net$"#, options: .regularExpression) != nil {
            return value
        }
        let parts = value.split(separator: ".", omittingEmptySubsequences: false)
        let numbers = parts.compactMap { UInt8($0) }
        guard parts.count == 4, numbers.count == 4, numbers[0] == 100,
              (64...127).contains(numbers[1]), numbers.map({ String($0) }).joined(separator: ".") == value else { return nil }
        return value
    }

    init?(_ text: String) {
        let words = text.split(whereSeparator: { $0.isWhitespace })
        guard words.count == 2 else { return nil }
        let value = String(words[1])
        let units = [("ms", 1.0), ("µs", 0.001), ("us", 0.001), ("ns", 0.000001), ("s", 1000.0)]
        guard let (unit, factor) = units.first(where: { value.hasSuffix($0.0) }),
              let amount = Double(value.dropLast(unit.count)), amount.isFinite, amount >= 0 else { return nil }
        ms = amount * factor
        let path = String(words[0])
        if path == "direct" { route = "直连" }
        else if path == "peer" { route = "节点中继" }
        else if path.hasPrefix("DERP("), path.hasSuffix(")") {
            route = "DERP 中继 · " + path.dropFirst(5).dropLast().uppercased()
        } else { route = "路径未知" }
    }
}

#if !STATS_ONLY
import SwiftUI
import Network
import Darwin
import AppKit

// One read-only greeting check. All completion paths run on the main queue.
private final class SSHGreeting {
    private let connection: NWConnection
    private var completion: ((Int?) -> Void)?
    private let start = DispatchTime.now()

    init(host: String) {
        connection = NWConnection(host: NWEndpoint.Host(host), port: 22, using: .tcp)
    }

    @MainActor func check() async -> Int? {
        await withCheckedContinuation { continuation in
            completion = { continuation.resume(returning: $0) }
            connection.stateUpdateHandler = { [weak self] state in
                guard let self else { return }
                switch state {
                case .ready:
                    connection.receive(minimumIncompleteLength: 4, maximumLength: 4) { [weak self] data, _, _, _ in
                        guard let self else { return }
                        let ms = (DispatchTime.now().uptimeNanoseconds - start.uptimeNanoseconds) / 1_000_000
                        finish(data == Data("SSH-".utf8) ? max(1, Int(ms)) : nil)
                    }
                case .failed, .cancelled: finish(nil)
                default: break
                }
            }
            connection.start(queue: .main)
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) { self.finish(nil) }
        }
    }

    private func finish(_ value: Int?) {
        guard let callback = completion else { return }
        completion = nil
        connection.stateUpdateHandler = nil
        connection.cancel()
        callback(value)
    }
}

struct SSHHealth: View {
    let host: String
    let server: NodeConnection
    @State private var enabled: Bool
    @State private var sleeping = false
    @State private var stats: SSHStats
    @State private var checking = false
    @State private var observed = false
    @State private var info = false

    private static func key(_ host: String) -> String { "ssh-health.v1." + host }
    static func forget(_ host: String) {
        UserDefaults.standard.removeObject(forKey: key(host))
        UserDefaults.standard.removeObject(forKey: key(host) + ".on")
    }

    init(host: String, server: NodeConnection) {
        self.server = server
        self.host = host
        let key = Self.key(host)
        let data = UserDefaults.standard.data(forKey: key) ?? Data()
        let readings = (try? JSONDecoder().decode([SSHReading].self, from: data)) ?? []
        _stats = State(initialValue: SSHStats(readings, now: .now))
        _enabled = State(initialValue: UserDefaults.standard.bool(forKey: key + ".on"))
    }

    private var latest: SSHReading? { observed ? stats.readings.last : nil }

    @MainActor private func sample() async {
        observed = false
        checking = false
        stats = SSHStats(stats.readings, now: .now)
        guard enabled, !sleeping else { return }
        var first = true
        while !Task.isCancelled {
            checking = true
            let start = Date()
            let result = await SSHGreeting(host: host).check()
            guard !Task.isCancelled, enabled, !sleeping else { return }
            checking = false
            let elapsed = Date().timeIntervalSince(start)
            if elapsed >= 0 && elapsed < 8 {
                let reading = SSHReading(at: start, milliseconds: result, startsRun: first)
                stats = SSHStats(stats.readings + [reading], now: .now)
                observed = true
                first = false
                if let data = try? JSONEncoder().encode(stats.readings) {
                    UserDefaults.standard.set(data, forKey: Self.key(host))
                }
            } else {
                first = true
                observed = false
            }
            do { try await Task.sleep(for: .seconds(max(1, 30 - elapsed))) }
            catch { return }
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 15) {
            HStack(spacing: 9) {
                Image(systemName: "terminal").foregroundStyle(NodePalette.muted)
                Text("网络与 SSH").font(.system(size: 14, weight: .semibold))
                Button { info.toggle() } label: { Image(systemName: "info.circle") }
                    .buttonStyle(.plain).foregroundStyle(NodePalette.muted)
                    .accessibilityLabel("查看检测说明")
                    .popover(isPresented: $info) {
                        Text("上下行为两端网卡的实际流量，不是带宽上限或 SSH 专属流量。Mac 每 2 秒采样，工作站每 10 秒读取一次。\n\n检测 \(host):22 的 SSH 问候响应，超时 5 秒，不发送账号或密码。响应耗时包含地址解析、建连及服务响应。\n\n最近 24 小时内，从成功变为失败记一次断联。时长从首次失败估算到恢复或最后一次检测。应用退出、休眠和暂停期间不计。\n\n检测失败也可能是 SSH 服务未启动或端口不同，不代表已有会话一定掉线。")
                            .frame(width: 300).fixedSize(horizontal: false, vertical: true).padding(18)
                    }
                if let latest {
                    Text(latest.reachable ? "可达" : "无响应")
                        .foregroundStyle(latest.reachable ? NodePalette.success : NodePalette.warning)
                } else if checking { Text("检测中…").foregroundStyle(NodePalette.muted) }
                Spacer()
                Text(enabled ? "近 24 小时 · \(stats.readings.count) 次检测" : "每 30 秒检测一次 · 端口 22")
                    .foregroundStyle(NodePalette.muted)
                Toggle("SSH 检测", isOn: $enabled).labelsHidden().toggleStyle(.switch)
                    .controlSize(.small).tint(NodePalette.accent)
            }
            if enabled {
                EndpointPanel(server: server, sleeping: sleeping)
                Divider()
                HStack(spacing: 8) {
                    metric("最近响应", latest?.milliseconds.map { "\($0) ms" } ?? "—")
                    metric("平均响应", stats.average.map { "\($0) ms" } ?? "—")
                    metric("成功率", stats.successRate.map { String(format: "%.1f%%", $0) } ?? "—")
                    metric("断联次数", stats.readings.isEmpty ? "—" : "\(stats.outages) 次")
                    metric("估计中断时长", duration)
                }
                VStack(spacing: 7) {
                    HStack(spacing: 3) {
                        ForEach(0..<60, id: \.self) { index in
                            RoundedRectangle(cornerRadius: 2)
                                .fill(color(stats.minutes[index]))
                                .frame(maxWidth: .infinity).frame(height: 14)
                                .help(hint(index))
                        }
                    }
                    HStack {
                        Text("近 60 分钟")
                        Spacer()
                        Text("绿 · 正常     橙 · 有失败     灰 · 未检测")
                    }.font(.system(size: 11)).foregroundStyle(NodePalette.muted)
                }
            }
        }
        .font(.system(size: 12)).padding(18).frame(width: 697)
        .background(NodePalette.panel, in: RoundedRectangle(cornerRadius: 16))
        .onChange(of: enabled) { _, on in
            UserDefaults.standard.set(on, forKey: Self.key(host) + ".on")
        }
        .onReceive(NSWorkspace.shared.notificationCenter.publisher(for: NSWorkspace.willSleepNotification)) { _ in sleeping = true }
        .onReceive(NSWorkspace.shared.notificationCenter.publisher(for: NSWorkspace.didWakeNotification)) { _ in sleeping = false }
        .task(id: enabled && !sleeping) { await sample() }
    }

    private var duration: String {
        let s = stats.downSeconds
        if stats.readings.isEmpty { return "—" }
        if s >= 3600 { return "\(s / 3600) 时 \(s / 60 % 60) 分" }
        return s < 60 ? "\(s) 秒" : "\(s / 60) 分 \(s % 60) 秒"
    }

    private func color(_ value: Bool?) -> Color {
        guard let value else { return NodePalette.track }
        return value ? NodePalette.accent : .orange
    }

    private func hint(_ index: Int) -> String {
        let result = stats.minutes[index].map { $0 ? "正常" : "有失败" } ?? "未检测"
        return "\(59 - index) 分钟前 · " + result
    }

    private func metric(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(label).foregroundStyle(NodePalette.muted)
            Text(value).font(.system(size: 17, weight: .semibold)).monospacedDigit()
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

// Exclude tunnel and loopback traffic so VPN packets are not counted twice.
private struct LinkCounters {
    let time = ProcessInfo.processInfo.systemUptime
    var interfaces: [String: (UInt32, UInt32)] = [:]

    init() {
        var head: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&head) == 0, let head else { return }
        defer { freeifaddrs(head) }
        var cursor: UnsafeMutablePointer<ifaddrs>? = head
        while let item = cursor {
            let entry = item.pointee
            cursor = entry.ifa_next
            guard entry.ifa_addr?.pointee.sa_family == UInt8(AF_LINK),
                  entry.ifa_flags & UInt32(IFF_UP) != 0,
                  let data = entry.ifa_data else { continue }
            let name = String(cString: entry.ifa_name)
            guard name.hasPrefix("en") else { continue }
            let counters = data.assumingMemoryBound(to: if_data.self).pointee
            interfaces[name] = (counters.ifi_ibytes, counters.ifi_obytes)
        }
    }

    func rates(since previous: LinkCounters) -> NetworkReport.Rates? {
        let seconds = time - previous.time
        guard seconds > 0, seconds < 6, !interfaces.isEmpty,
              interfaces.keys == previous.interfaces.keys else { return nil }
        var rx = 0.0, tx = 0.0
        for (name, current) in interfaces {
            guard let last = previous.interfaces[name],
                  current.0 >= last.0, current.1 >= last.1 else { return nil }
            rx += Double(current.0 - last.0)
            tx += Double(current.1 - last.1)
        }
        return .init(rx: rx / seconds, tx: tx / seconds)
    }
}

private struct EndpointPanel: View {
    let server: NodeConnection
    let sleeping: Bool
    @State private var local: NetworkReport.Rates?
    @State private var remote: NetworkReport.Rates?
    @State private var pathLabel = "检测中"
    @State private var reportedIP: String?
    @State private var serverLabel = "检测中"

    var body: some View {
        VStack(spacing: 13) {
            HStack(spacing: 20) {
                endpoint("这台 Mac", symbol: "laptopcomputer", status: pathLabel, rates: local)
                Divider().frame(height: 46)
                endpoint("工作站", symbol: "server.rack", status: serverLabel, rates: remote)
            }
            TailscaleLink(target: TailProbe.target(server.origin.host) ?? reportedIP, sleeping: sleeping)
        }
        .task(id: sleeping) { await watchLocal() }
        .task(id: sleeping) { await watchRemote() }
    }

    private func endpoint(_ title: String, symbol: String, status: String, rates: NetworkReport.Rates?) -> some View {
        VStack(alignment: .leading, spacing: 9) {
            HStack(spacing: 7) {
                Image(systemName: symbol).foregroundStyle(NodePalette.muted)
                Text(title).fontWeight(.semibold)
                Spacer()
                Text(status).foregroundStyle(NodePalette.muted)
            }
            HStack(spacing: 8) {
                speed("下载", direction: "arrow.down", value: rates?.rx)
                speed("上传", direction: "arrow.up", value: rates?.tx)
            }
        }.frame(maxWidth: .infinity)
    }

    private func speed(_ title: String, direction: String, value: Double?) -> some View {
        HStack(spacing: 4) {
            Image(systemName: direction).foregroundStyle(NodePalette.success)
            Text(title).foregroundStyle(NodePalette.muted)
            Text(NetworkReport.Rates.format(value)).monospacedDigit().fontWeight(.medium)
        }.lineLimit(1).frame(maxWidth: .infinity, alignment: .leading)
    }

    @MainActor private func watchLocal() async {
        local = nil
        guard !sleeping else { return }
        let monitor = NWPathMonitor()
        monitor.start(queue: .main)
        defer { monitor.cancel() }
        var previous = LinkCounters()
        while !Task.isCancelled {
            do { try await Task.sleep(for: .seconds(2)) } catch { return }
            let path = monitor.currentPath
            let current = LinkCounters()
            local = path.status == .satisfied ? current.rates(since: previous) : nil
            previous = current
            if path.status != .satisfied { pathLabel = "无可用路由" }
            else if path.usesInterfaceType(.wifi) { pathLabel = "Wi-Fi" }
            else if path.usesInterfaceType(.wiredEthernet) { pathLabel = "以太网" }
            else { pathLabel = "网络可用" }
        }
    }

    @MainActor private func watchRemote() async {
        remote = nil
        guard !sleeping else { return }
        while !Task.isCancelled {
            do {
                guard let saved = try NodeKeychain.load(for: server.origin) else { throw NodeError.authentication }
                let client = NodeClient(origin: server.origin, cookies: saved.cookies)
                let report = try await client.networkReport(using: server.backend)
                guard !Task.isCancelled else { return }
                if report.fresh(at: .now) {
                    remote = report.network
                    reportedIP = TailProbe.target(report.tailscale?.ip)
                    serverLabel = report.tailscale?.online.map { $0 ? "Tailscale 在线" : "Tailscale 离线" } ?? "遥测可达"
                } else {
                    serverLabel = "数据已过期"
                    remote = nil
                }
            } catch {
                guard !Task.isCancelled else { return }
                remote = nil
                if case NodeError.authentication = error { serverLabel = "请刷新登录" }
                else { serverLabel = "遥测不可用" }
            }
            do { try await Task.sleep(for: .seconds(10)) } catch { return }
        }
    }
}

private struct TailscaleLink: View {
    let target: String?
    let sleeping: Bool
    @State private var result: TailProbe?
    @State private var history: [Double] = []
    @State private var note = "检测中…"
    @State private var help = false

    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: "network").foregroundStyle(NodePalette.muted)
            Text("Tailscale").fontWeight(.semibold)
            if let result {
                Text(result.route)
                    .foregroundStyle(result.route == "直连" ? NodePalette.success : NodePalette.warning)
                Spacer()
                Text("往返").foregroundStyle(NodePalette.muted)
                Text(latency(result.ms)).monospacedDigit()
                if !history.isEmpty {
                    Text("近 \(history.count) 次均值").foregroundStyle(NodePalette.muted)
                    Text(latency(history.reduce(0, +) / Double(history.count))).monospacedDigit()
                }
            } else {
                Text(note).foregroundStyle(NodePalette.muted)
                Spacer()
            }
            Button { help.toggle() } label: { Image(systemName: "info.circle") }
                .buttonStyle(.plain).foregroundStyle(NodePalette.muted)
                .accessibilityLabel("Tailscale 检测说明")
                .popover(isPresented: $help) {
                    Text("在 Mac 安装 Tailscale 后，从工程目录运行 ./install-tail-probe.sh。每 30 秒向工作站执行一次 Tailscale ping，最多两次探测，显示最后成功的路径和往返延迟。均值仅统计本轮最近 10 次成功结果。检测可能促成直连。此路径与 SSH 响应分开统计。")
                        .fixedSize(horizontal: false, vertical: true).frame(width: 310).padding(18)
                }
        }
        .task(id: sleeping ? nil : target) {
            result = nil
            history = []
            guard !sleeping, let target else { note = "等待工作站 Tailscale 地址"; return }
            note = "检测中…"
            while !Task.isCancelled {
                let text = await probe(target)
                guard !Task.isCancelled else { return }
                result = TailProbe(text)
                if let result {
                    history = Array((history + [result.ms]).suffix(10))
                } else {
                    switch text {
                    case "script": note = "待安装检测脚本"
                    case "missing": note = "未找到 Tailscale CLI"
                    case "timeout": note = "探测超时"
                    default: note = "未取得链路数据"
                    }
                }
                do { try await Task.sleep(for: .seconds(30)) } catch { return }
            }
        }
    }

    private func latency(_ ms: Double) -> String {
        ms < 1 ? "<1 ms" : String(format: "%.0f ms", ms)
    }

    private func probe(_ host: String) async -> String {
        guard let folder = try? FileManager.default.url(for: .applicationScriptsDirectory, in: .userDomainMask, appropriateFor: nil, create: false),
              let task = try? NSUserUnixTask(url: folder.appendingPathComponent("node-tail-ping")) else { return "script" }
        let pipe = Pipe()
        task.standardOutput = pipe.fileHandleForWriting
        return await withCheckedContinuation { continuation in
            task.execute(withArguments: [host]) { error in
                pipe.fileHandleForWriting.closeFile()
                let data = pipe.fileHandleForReading.readDataToEndOfFile()
                let response = String(decoding: data, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
                continuation.resume(returning: error == nil ? response : "script")
            }
        }
    }
}
#endif
