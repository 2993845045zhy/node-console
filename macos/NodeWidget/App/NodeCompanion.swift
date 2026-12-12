import AppKit
import SwiftUI
import WidgetKit

@MainActor
final class SetupModel: ObservableObject {
    @Published var address = ""
    @Published var password = ""
    @Published private(set) var snapshot: NodeSnapshot?
    @Published private(set) var state: NodeWidgetState = .setup
    @Published private(set) var busy = false
    @Published private(set) var editing = false
    @Published private(set) var message: String?
    @Published private var configuration = NodeStorage.configuration()
    private var lastAttempt: Date?

    init() {
        address = origin?.absoluteString ?? ""
        if configuration.demo {
            snapshot = .sample()
            state = .demo
        } else if configuration.paused == true {
            state = .paused
        } else if let connection = configuration.connection {
            snapshot = NodeStorage.cached(for: connection)
            state = snapshot.map { $0.expiredAt > .now ? .live : .stale } ?? .offline
        }
    }

    var activeServer: NodeConnection? { configuration.activeConnection }
    var origin: URL? { configuration.connection?.origin }
    var showsForm: Bool { origin == nil || editing || state == .signIn }
    var canReuse: Bool { state != .signIn && configuration.canReuseCredentials(for: address) }
    var canSubmit: Bool { !busy && !address.isEmpty && (canReuse || !password.isEmpty) }

    func activate() async {
        guard configuration.activeConnection != nil, !showsForm, !busy,
              lastAttempt.map({ Date().timeIntervalSince($0) >= 60 }) ?? true else { return }
        await refresh()
    }

    func edit(_ enabled: Bool) {
        guard !busy else { return }
        address = origin?.absoluteString ?? ""
        password = ""
        message = nil
        editing = enabled
    }

    func connect() async {
        guard canSubmit else { return }
        if password.isEmpty && canReuse {
            edit(false)
            await refresh()
            return
        }
        busy = true
        message = nil
        defer { busy = false }
        do {
            let url = try NodeConnection.origin(from: address)
            let client = NodeClient(origin: url)
            let (connection, data) = try await client.discoverAndLogin(password: password)
            try NodeKeychain.save(NodeCredential(password: password, cookies: client.cookies), for: url)
            let previous = origin
            let next = NodeStorage.Configuration(connection: connection)
            do {
                try NodeStorage.setConfiguration(next)
            } catch {
                if previous != url { try? NodeKeychain.remove(for: url) }
                throw error
            }
            configuration = next
            address = url.absoluteString
            password = ""
            editing = false
            lastAttempt = .now
            snapshot = data
            state = data.expiredAt > .now ? .live : .stale
            try? NodeStorage.cache(data, for: connection)
            if let previous, previous != url {
                try? NodeKeychain.remove(for: previous)
                if previous.host != url.host, let host = previous.host { SSHHealth.forget(host) }
            }
            reloadWidget()
        } catch {
            message = error.localizedDescription
        }
    }

    func refresh() async {
        guard let connection = configuration.connection, !busy else { return }
        busy = true
        message = nil
        lastAttempt = .now
        defer { busy = false }
        if configuration.activeConnection == nil {
            guard apply(.init(connection: connection)) else { return }
        }
        do {
            let data = try await NodeClient.refresh(connection)
            snapshot = data
            state = data.expiredAt > .now ? .live : .stale
        } catch NodeError.authentication {
            snapshot = NodeStorage.cached(for: connection)
            state = .signIn
            address = connection.origin.absoluteString
            password = ""
            message = "请重新输入这台工作站的密码。"
        } catch {
            snapshot = NodeStorage.cached(for: connection)
            state = snapshot == nil ? .offline : .stale
            message = error.localizedDescription
        }
        reloadWidget()
    }

    func demo(_ enabled: Bool) {
        guard !busy, origin == nil, apply(.init(demo: enabled)) else { return }
        password = ""
        snapshot = enabled ? .sample() : nil
        state = enabled ? .demo : .setup
        reloadWidget()
    }

    func pause() {
        guard !busy, let connection = configuration.connection,
              apply(.init(connection: connection, paused: true)) else { return }
        snapshot = nil
        state = .paused
        edit(false)
        reloadWidget()
    }

    func forget() {
        guard !busy, let origin else { return }
        do {
            try NodeKeychain.remove(for: origin)
            guard apply(.init()) else { return }
            NodeStorage.clearSnapshot()
            if let host = origin.host { SSHHealth.forget(host) }
            snapshot = nil
            state = .setup
            edit(false)
            reloadWidget()
        } catch {
            message = error.localizedDescription
        }
    }

    private func apply(_ next: NodeStorage.Configuration) -> Bool {
        do {
            try NodeStorage.setConfiguration(next)
            configuration = next
            message = nil
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    private func reloadWidget() {
        WidgetCenter.shared.reloadTimelines(ofKind: "NodeConsoleWidget")
    }
}

private struct ConsoleButton: ButtonStyle {
    var primary = false
    @Environment(\.isEnabled) private var enabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 13, weight: .semibold))
            .frame(maxWidth: .infinity, minHeight: 38)
            .foregroundStyle(primary ? Color(red: 0.02, green: 0.16, blue: 0.12) : NodePalette.ink)
            .background(primary ? NodePalette.accent : NodePalette.track, in: RoundedRectangle(cornerRadius: 11))
            .contentShape(Rectangle())
            .opacity(enabled ? (configuration.isPressed ? 0.72 : 1) : 0.52)
    }
}

@MainActor
struct SetupView: View {
    @StateObject private var model = SetupModel()
    @Environment(\.openURL) private var openURL
    @Environment(\.scenePhase) private var phase
    @State private var wide = true
    @State private var confirmingForget = false
    private let panelHeight: CGFloat = 267

    private var statusColor: Color {
        switch model.state {
        case .live: return NodePalette.success
        case .offline, .signIn, .stale: return NodePalette.warning
        default: return NodePalette.muted
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 22) {
            HStack(spacing: 12) {
                Text("Node").font(NodeType.number(24)).tracking(-0.24)
                Divider().frame(height: 17)
                Text("工作站").font(.system(size: 14, weight: .medium)).foregroundStyle(NodePalette.muted)
                Spacer()
                if model.busy { ProgressView().controlSize(.small) }
                HStack(spacing: 6) {
                    Circle().frame(width: 6, height: 6)
                    Text(model.busy ? "正在连接" : model.state.label)
                }
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(statusColor)
                .padding(.horizontal, 11).frame(height: 26)
                .background(statusColor.opacity(0.11), in: Capsule())
                if model.origin != nil {
                    Menu {
                        Button("编辑连接") { model.edit(true) }
                        if model.state != .paused {
                            Button("暂停同步") { model.pause() }
                        }
                        Divider()
                        Button("忘记工作站…", role: .destructive) { confirmingForget = true }
                    } label: {
                        Image(systemName: "ellipsis.circle").font(.system(size: 17))
                    }
                    .menuStyle(.borderlessButton).menuIndicator(.hidden)
                    .frame(width: 24).disabled(model.busy)
                    .accessibilityLabel("连接选项")
                }
            }
            HStack(alignment: .top, spacing: 28) {
                VStack(alignment: .leading, spacing: 14) {
                    if model.showsForm { form } else { dashboard }
                    if let message = model.message {
                        Text(message).font(.system(size: 12)).foregroundStyle(NodePalette.warning)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
                .frame(width: 300, alignment: .leading)
                preview
            }
            if let server = model.activeServer, let host = server.origin.host {
                SSHHealth(host: host, server: server).id(server.origin)
            }
        }
        .padding(.horizontal, 28).padding(.bottom, 28).padding(.top, 36)
        .background(NodePalette.base)
        .foregroundStyle(NodePalette.ink)
        .task { await model.activate() }
        .onChange(of: phase) { _, next in
            if next == .active { Task { await model.activate() } }
        }
        .alert("忘记这台工作站？", isPresented: $confirmingForget) {
            Button("取消", role: .cancel) {}
            Button("忘记工作站", role: .destructive) { model.forget() }
        } message: {
            Text("将从这台 Mac 移除工作站地址、钥匙串凭据和缓存。只想暂时停止更新，请选择“暂停同步”。")
        }
    }

    private var form: some View {
        let editing = model.origin != nil
        return VStack(alignment: .leading, spacing: 16) {
            Text(model.state == .signIn ? "重新登录" : (editing ? "编辑连接" : "连接工作站"))
                .font(.system(size: 21, weight: .bold))
            field("控制台地址", symbol: "globe") {
                TextField("https://node.example.ts.net", text: $model.address)
                    .accessibilityLabel("控制台 HTTPS 地址")
            }
            field("登录密码", symbol: "lock") {
                SecureField(model.canReuse ? "留空使用已保存的密码" : "输入 Node 密码", text: $model.password)
                    .accessibilityLabel("登录密码")
            }
            Label("密码保存在此 Mac 的钥匙串中，下次自动连接。", systemImage: "checkmark.shield")
                .font(.system(size: 11.5)).foregroundStyle(NodePalette.muted)
                .fixedSize(horizontal: false, vertical: true)
            HStack(spacing: 10) {
                Button(editing ? "保存并连接" : "连接工作站") { Task { await model.connect() } }
                    .buttonStyle(ConsoleButton(primary: true))
                    .keyboardShortcut(.defaultAction).disabled(!model.canSubmit)
                if editing && model.state != .signIn {
                    Button("取消") { model.edit(false) }
                        .buttonStyle(ConsoleButton()).frame(width: 80)
                } else if !editing {
                    Button(model.state == .demo ? "退出演示" : "演示") { model.demo(model.state != .demo) }
                        .buttonStyle(ConsoleButton()).frame(width: 84)
                }
            }
        }
        .disabled(model.busy)
    }

    private func field<Content: View>(_ title: String, symbol: String,
                                      @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            Text(title).font(.system(size: 12, weight: .medium))
            HStack(spacing: 9) {
                Image(systemName: symbol).frame(width: 16).foregroundStyle(NodePalette.muted)
                content().textFieldStyle(.plain).font(.system(size: 13))
            }
            .padding(.horizontal, 12).frame(height: 40)
            .background(NodePalette.panel, in: RoundedRectangle(cornerRadius: 11))
            .overlay(RoundedRectangle(cornerRadius: 11).strokeBorder(NodePalette.track, lineWidth: 1))
        }
    }

    private var dashboard: some View {
        let paused = model.state == .paused
        return VStack(alignment: .leading, spacing: 0) {
            Text("我的工作站").font(.system(size: 21, weight: .bold))
            Spacer(minLength: 16)
            if let origin = model.origin {
                HStack(spacing: 11) {
                    Image(systemName: "server.rack").font(.system(size: 18))
                        .frame(width: 38, height: 38)
                        .foregroundStyle(NodePalette.success)
                        .background(NodePalette.accent.opacity(0.12), in: RoundedRectangle(cornerRadius: 10))
                    VStack(alignment: .leading, spacing: 3) {
                        Text(String(origin.host?.split(separator: ".").first ?? "Node"))
                            .font(.system(size: 15, weight: .semibold))
                        Text(origin.absoluteString).font(.system(size: 12))
                            .foregroundStyle(NodePalette.muted).textSelection(.enabled)
                    }.lineLimit(1).truncationMode(.middle)
                }.help(origin.absoluteString)
            }
            Spacer(minLength: 16)
            VStack(spacing: 12) {
                row("key", "自动登录", "系统钥匙串")
                Divider()
                row("clock", "上次采样", paused ? "已暂停" : (model.snapshot?.sampledAt.formatted(date: .abbreviated, time: .shortened) ?? "暂无数据"))
            }
            .padding(.horizontal, 14).padding(.vertical, 19)
            .background(NodePalette.panel, in: RoundedRectangle(cornerRadius: 14))
            Spacer(minLength: 16)
            HStack(spacing: 10) {
                if let origin = model.origin {
                    Button { openURL(origin) } label: { Label("打开控制台", systemImage: "arrow.up.right") }
                        .buttonStyle(ConsoleButton(primary: true))
                }
                Button {
                    Task { await model.refresh() }
                } label: {
                    Label(paused ? "恢复同步" : (model.state == .live ? "刷新" : "重新连接"),
                          systemImage: paused ? "play" : "arrow.clockwise")
                }
                .buttonStyle(ConsoleButton()).disabled(model.busy).frame(width: 116)
            }
        }
        .frame(height: panelHeight)
    }

    private func row(_ symbol: String, _ title: String, _ value: String) -> some View {
        HStack(spacing: 8) {
            Image(systemName: symbol).frame(width: 16)
            Text(title)
            Spacer()
            Text(value).foregroundStyle(NodePalette.ink)
        }
        .font(.system(size: 12)).foregroundStyle(NodePalette.muted)
    }

    private var preview: some View {
        let sample = model.state == .setup || model.state == .demo
        return VStack(spacing: 17) {
            HStack {
                Text(sample ? "示例预览" : "桌面小组件").font(.system(size: 14, weight: .semibold))
                Spacer()
                Picker("预览尺寸", selection: $wide) {
                    Text("小号").tag(false)
                    Text("中号").tag(true)
                }.pickerStyle(.segmented).labelsHidden().frame(width: 116)
            }
            NodeCard(snapshot: sample ? .sample() : model.snapshot, state: sample ? .demo : model.state, wide: wide)
                .frame(width: wide ? 329 : 155, height: 155)
                .background { NodeCardBackground() }
                .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                .shadow(color: .black.opacity(0.09), radius: 9, y: 4)
            Text("右键点击桌面 → 编辑小组件 → 搜索「Node 工作站」")
                .font(.system(size: 11.5)).foregroundStyle(NodePalette.muted)
        }
        .frame(width: 329).padding(20).frame(height: panelHeight)
        .background(NodePalette.track.opacity(0.68), in: RoundedRectangle(cornerRadius: 20))
    }
}

@main struct NodeCompanion: App {
    var body: some Scene {
        Window("Node 工作站", id: "workstation") {
            SetupView()
                .onOpenURL { url in
                    if url.scheme == "node-console-widget" { NSApp.activate(ignoringOtherApps: true) }
                }
        }
        .windowStyle(.hiddenTitleBar)
        .windowResizability(.contentSize)
    }
}

#if DEBUG
@MainActor
struct NodeCardPreviews: PreviewProvider {
    static var previews: some View {
        Group {
            examples.preferredColorScheme(.dark).previewDisplayName("深色")
            examples.preferredColorScheme(.light).previewDisplayName("浅色")
        }
    }

    private static var examples: some View {
        let edge = NodeSnapshot(cpu: 0, gpu: 100, memory: 100, disk: 4,
                                modelOnline: false, gpuTemperature: 85, sampledAt: .now)
        let cpuOnly = NodeSnapshot(cpu: 0, gpu: nil, memory: 100, disk: 99,
                                   modelOnline: false, gpuTemperature: nil, sampledAt: .now)
        let fullLoad = NodeSnapshot(cpu: 100, gpu: 100, memory: 100, disk: 100,
                                    modelOnline: false, gpuTemperature: 150, sampledAt: .now)
        let missing = NodeSnapshot(cpu: nil, gpu: nil, memory: nil, disk: nil,
                                   modelOnline: nil, gpuTemperature: nil, sampledAt: .now)
        return VStack(spacing: 16) {
            row(snapshot: .sample(), state: .live)
            row(snapshot: edge, state: .stale, compact: true)
            row(snapshot: cpuOnly, state: .live, compact: true)
            row(snapshot: fullLoad, state: .live, compact: true)
            row(snapshot: missing, state: .signIn, compact: true)
        }
        .padding(16)
        .background(NodePalette.base)
    }

    private static func row(snapshot: NodeSnapshot, state: NodeWidgetState, compact: Bool = false) -> some View {
        HStack(alignment: .top, spacing: 16) {
            card(snapshot: snapshot, state: state,
                 size: compact ? CGSize(width: 141, height: 141) : CGSize(width: 155, height: 155), wide: false)
            card(snapshot: snapshot, state: state,
                 size: compact ? CGSize(width: 294, height: 146) : CGSize(width: 329, height: 155), wide: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private static func card(snapshot: NodeSnapshot, state: NodeWidgetState, size: CGSize, wide: Bool) -> some View {
        NodeCard(snapshot: snapshot, state: state, wide: wide)
            .frame(width: size.width, height: size.height)
            .background { NodeCardBackground() }
            .clipShape(RoundedRectangle(cornerRadius: 22))
    }
}
#endif
