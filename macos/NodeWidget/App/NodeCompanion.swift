import AppKit
import SwiftUI
import WidgetKit

@MainActor
final class SetupModel: ObservableObject {
    @Published var address: String
    @Published var password = ""
    @Published var snapshot: NodeSnapshot?
    @Published var state: NodeWidgetState
    @Published var busy = false
    @Published var message: String?

    private var configuration: NodeStorage.Configuration

    init() {
        let saved = NodeStorage.configuration()
        configuration = saved
        address = saved.connection?.origin.absoluteString ?? ""
        if saved.demo {
            snapshot = .sample()
            state = .demo
        } else if let connection = saved.connection {
            let cached = NodeStorage.cached(for: connection)
            snapshot = cached
            state = cached.map { $0.expiredAt > .now ? .live : .stale } ?? .offline
        } else {
            state = .setup
        }
    }

    var origin: URL? { configuration.connection?.origin }
    var hasConnection: Bool { configuration.connection != nil }

    func connect() async {
        guard !busy else { return }
        busy = true
        message = nil
        defer { busy = false }
        do {
            let origin = try NodeConnection.origin(from: address)
            let client = NodeClient(origin: origin)
            let (connection, data) = try await client.discoverAndLogin(password: password)
            try NodeKeychain.save(NodeCredential(password: password, cookies: client.cookies), for: origin)
            let previous = configuration.connection
            let next = NodeStorage.Configuration(connection: connection)
            try NodeStorage.setConfiguration(next)
            try? NodeStorage.cache(data, for: connection)
            if let previous, previous.origin != origin { try? NodeKeychain.remove(for: previous.origin) }
            configuration = next
            password = ""
            address = origin.absoluteString
            snapshot = data
            state = data.expiredAt > .now ? .live : .stale
            message = "已连接。可在桌面右键选择「编辑小组件」，添加 Node 工作站。"
            reloadWidget()
        } catch {
            message = error.localizedDescription
        }
    }

    func refresh() async {
        guard let connection = configuration.connection, !busy else { return }
        if configuration.demo {
            configuration.demo = false
            do { try NodeStorage.setConfiguration(configuration) }
            catch { configuration.demo = true; message = error.localizedDescription; return }
        }
        busy = true
        message = nil
        defer { busy = false }
        do {
            let data = try await NodeClient.refresh(connection)
            snapshot = data
            state = data.expiredAt > .now ? .live : .stale
        } catch NodeError.authentication {
            snapshot = NodeStorage.cached(for: connection)
            state = .signIn
            message = NodeError.authentication.localizedDescription
        } catch {
            snapshot = NodeStorage.cached(for: connection)
            state = snapshot == nil ? .offline : .stale
            message = error.localizedDescription
        }
        reloadWidget()
    }

    func demo() {
        var next = configuration
        next.demo = true
        do {
            try NodeStorage.setConfiguration(next)
            configuration = next
            snapshot = .sample()
            state = .demo
            message = "演示模式使用示例数据。"
            reloadWidget()
        } catch {
            message = error.localizedDescription
        }
    }

    func disconnect() {
        let previousOrigin = origin
        do {
            try NodeStorage.setConfiguration(.init())
            NodeStorage.clearSnapshot()
            configuration = .init()
            password = ""
            snapshot = nil
            state = .setup
            message = "已断开连接。"
            reloadWidget()
            if let previousOrigin { try NodeKeychain.remove(for: previousOrigin) }
        } catch {
            message = error.localizedDescription
        }
    }

    private func reloadWidget() {
        WidgetCenter.shared.reloadTimelines(ofKind: "NodeConsoleWidget")
    }
}

@MainActor
struct SetupView: View {
    @StateObject private var model = SetupModel()
    @Environment(\.openURL) private var openURL

    var body: some View {
        HStack(alignment: .top, spacing: 26) {
            VStack(alignment: .leading, spacing: 16) {
                Text("Node 工作站").font(.system(size: 24, weight: .bold))
                VStack(alignment: .leading, spacing: 7) {
                    Text("控制台 HTTPS 地址").font(.caption.weight(.semibold))
                    TextField("https://node.example.ts.net", text: $model.address)
                        .accessibilityLabel("控制台 HTTPS 地址")
                    Text("控制台密码").font(.caption.weight(.semibold))
                    SecureField("Node 登录密码", text: $model.password)
                        .accessibilityLabel("控制台密码")
                }
                .textFieldStyle(.roundedBorder)
                HStack(spacing: 9) {
                    Button("连接") { Task { await model.connect() } }
                        .buttonStyle(.borderedProminent)
                        .tint(NodePalette.accent)
                        .foregroundStyle(Color.black)
                        .keyboardShortcut(.defaultAction)
                        .disabled(model.address.isEmpty || model.password.isEmpty || model.busy)
                    if model.hasConnection {
                        Button("刷新") { Task { await model.refresh() } }.disabled(model.busy)
                        if let origin = model.origin {
                            Button("打开网站") { openURL(origin) }
                        }
                    } else {
                        Button("演示") { model.demo() }.disabled(model.busy)
                    }
                    if model.busy { ProgressView().controlSize(.small) }
                }
                if let message = model.message {
                    Text(message)
                        .font(.caption)
                        .foregroundStyle(NodePalette.muted)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 0)
                if model.hasConnection || model.state == .demo {
                    Button("断开连接", role: .destructive) { model.disconnect() }
                        .buttonStyle(.plain)
                        .font(.caption)
                        .foregroundStyle(NodePalette.warning)
                        .disabled(model.busy)
                }
            }
            .frame(width: 300, alignment: .leading)
            VStack(alignment: .leading, spacing: 10) {
                NodeCard(snapshot: model.snapshot ?? (model.state == .setup ? .sample() : nil),
                         state: model.state == .setup ? .demo : model.state, wide: true)
                    .frame(width: 294, height: 146)
                    .background { NodeCardBackground() }
                    .clipShape(RoundedRectangle(cornerRadius: 21))
            }
            .padding(.top, 2)
        }
        .padding(24)
        .frame(minHeight: 310)
        .background(NodePalette.base)
        .foregroundStyle(NodePalette.ink)
        .preferredColorScheme(.dark)
    }
}

@main struct NodeCompanion: App {
    var body: some Scene {
        WindowGroup("Node 工作站") {
            SetupView()
                .onOpenURL { url in
                    if url.scheme == "node-console-widget" { NSApp.activate(ignoringOtherApps: true) }
                }
        }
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
