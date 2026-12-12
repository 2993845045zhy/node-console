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

#if !STATS_ONLY
import SwiftUI
import Network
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

    init(host: String) {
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
                Text("SSH 连接质量").font(.system(size: 14, weight: .semibold))
                Button { info.toggle() } label: { Image(systemName: "info.circle") }
                    .buttonStyle(.plain).foregroundStyle(NodePalette.muted)
                    .accessibilityLabel("查看检测说明")
                    .popover(isPresented: $info) {
                        Text("检测 \(host):22 的 SSH 问候响应，超时 5 秒，不发送账号或密码。响应耗时包含地址解析、建连及服务响应。\n\n最近 24 小时内，从成功变为失败记一次断联。时长从首次失败估算到恢复或最后一次检测。应用退出、休眠和暂停期间不计。\n\n检测失败也可能是 SSH 服务未启动或端口不同，不代表已有会话一定掉线。")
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
#endif
