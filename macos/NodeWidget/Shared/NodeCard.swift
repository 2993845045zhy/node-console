import AppKit
import CoreText
import SwiftUI
import WidgetKit

// Node's two surface palettes. Use the stronger green for small text on white.
enum NodePalette {
    static let base = color(light: 0xf9fafb, dark: 0x0e1113)
    static let panel = color(light: 0xffffff, dark: 0x161a1d)
    static let ink = color(light: 0x221e1f, dark: 0xeef1f3)
    static let muted = color(light: 0x6f6f6f, dark: 0x939da6)
    static let track = color(light: 0xeef0f1, dark: 0x282e33)
    static let accent = color(light: 0x10b981, dark: 0x34d399)
    static let success = color(light: 0x087954, dark: 0x4ade80)
    static let warning = color(light: 0x8a5a00, dark: 0xf8c96a)
    static let danger = color(light: 0xb01a2e, dark: 0xff8a98)

    private static func color(light: UInt32, dark: UInt32) -> Color {
        Color(nsColor: NSColor(name: nil) { appearance in
            let hex = appearance.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua ? dark : light
            return NSColor(srgbRed: CGFloat((hex >> 16) & 255) / 255,
                           green: CGFloat((hex >> 8) & 255) / 255,
                           blue: CGFloat(hex & 255) / 255, alpha: 1)
        })
    }
}

enum NodeType {
    private static let black = register("NodeOutfit-Black")
    private static let medium = register("NodeOutfit-Medium")

    static func number(_ size: CGFloat) -> Font {
        black.map { Font.custom($0, fixedSize: size) } ?? .system(size: size, weight: .black)
    }

    static let caption = medium.map { Font.custom($0, fixedSize: 12) } ?? .system(size: 12, weight: .medium)
    static let label = Font.system(size: 12, weight: .medium)

    private static func register(_ name: String) -> String? {
        guard let url = Bundle.main.url(forResource: name, withExtension: "ttf") else { return nil }
        if CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil) { return name }
        return NSFont(name: name, size: 12) == nil ? nil : name
    }
}

struct NodeCardBackground: View {
    var body: some View { NodePalette.panel }
}

struct NodeCard: View {
    let snapshot: NodeSnapshot?
    let state: NodeWidgetState
    var wide = false

    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.redactionReasons) private var redaction
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private struct Metric: Identifiable {
        let id: String
        let label: String
        let value: Double?

        var number: String { value.map { String(Int($0.rounded())) } ?? "—" }
        var spoken: String { value == nil ? "\(label) 无数据" : "\(label) 占用率 \(number)%" }
    }

    private var current: Bool { state == .live || state == .demo }
    private var fullColor: Bool { mode == .fullColor }
    private var ink: Color { fullColor ? NodePalette.ink : .white }
    private var muted: Color { fullColor ? NodePalette.muted : Color.white.opacity(0.82) }

    var body: some View {
        GeometryReader { proxy in
            let compact = proxy.size.width < (wide ? 315 : 150) || proxy.size.height < 150
            VStack(alignment: .leading, spacing: 0) {
                header
                if let snapshot {
                    metrics(snapshot, compact: compact)
                        .frame(maxHeight: .infinity)
                        .padding(.bottom, 3)
                    footer(snapshot)
                        .frame(height: 16)
                        .padding(.top, 5)
                } else {
                    emptyState
                }
            }
            .font(NodeType.label)
            .foregroundStyle(ink)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .padding(.horizontal, wide ? (compact ? 16 : 18) : (compact ? 14 : 16))
            .padding(.vertical, compact ? (wide ? 14 : 13) : 15)
        }
    }

    private var header: some View {
        HStack(spacing: 0) {
            Text("Node").font(NodeType.number(18)).tracking(-0.18).fixedSize()
            if !wide { Spacer(minLength: 4) }
            status.padding(.leading, wide ? 9 : 0)
            if wide {
                Spacer(minLength: 6)
                if let snapshot {
                    HStack(spacing: 4) {
                        icon("clock")
                        time(snapshot)
                    }
                    .foregroundStyle(muted)
                }
            }
        }
        .frame(height: 22)
    }

    private var statusColor: Color {
        guard fullColor else { return ink }
        switch state {
        case .live: return NodePalette.success
        case .stale, .signIn: return NodePalette.warning
        case .offline: return NodePalette.danger
        case .demo, .setup, .paused: return muted
        }
    }

    private var status: some View {
        let short = state == .stale ? "旧数据" : "离线"
        let compact = !wide && (state == .stale || state == .offline)
        return HStack(spacing: 5) {
            Circle().frame(width: 5, height: 5)
            Text(compact ? short : state.label)
                .font(.system(size: 11, weight: .medium))
        }
        .foregroundStyle(statusColor)
        .padding(.horizontal, 8)
        .frame(height: 21)
        .background((fullColor && state == .live ? NodePalette.accent : statusColor).opacity(0.12),
                    in: Capsule())
        .fixedSize()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(state.label)
    }

    @ViewBuilder
    private func metrics(_ snapshot: NodeSnapshot, compact: Bool) -> some View {
        let all = [
            Metric(id: "cpu", label: "CPU", value: snapshot.cpu),
            Metric(id: "gpu", label: "GPU", value: snapshot.gpu),
            Metric(id: "memory", label: "内存", value: snapshot.memory),
            Metric(id: "disk", label: "磁盘", value: snapshot.disk)
        ]
        // Keep the medium layout stable. On small widgets prefer two actual readings.
        let available = all.filter { $0.value != nil }
        let shown = wide ? all : Array((available + all.filter { $0.value == nil }).prefix(2))
        let gap: CGFloat = wide ? (compact ? 14 : 17) : (compact ? 10 : 14)
        let size: CGFloat = wide ? (compact ? 24 : 26) : (compact ? 22 : 24)
        if available.isEmpty {
            Text(state == .signIn ? "点按重新登录" : "暂无资源数据")
                .foregroundStyle(muted)
        } else {
            HStack(spacing: gap) {
                ForEach(shown) { metric in
                    column(metric, size: size)
                        .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
                }
            }
        }
    }

    private func column(_ metric: Metric, size: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 4) {
                icon(metric.id)
                Text(metric.label).font(metric.id == "cpu" || metric.id == "gpu" ? NodeType.caption : NodeType.label)
            }
            .foregroundStyle(muted)
            .frame(height: 16)

            HStack(alignment: .firstTextBaseline, spacing: 2) {
                Text(metric.number)
                    .font(NodeType.number(size))
                    .tracking(-size * 0.01)
                    .contentTransition(reduceMotion ? .identity : .numericText(value: metric.value ?? 0))
                if metric.value != nil {
                    Text("%").font(NodeType.caption).foregroundStyle(muted)
                }
            }
            .lineLimit(1)
            .fixedSize(horizontal: false, vertical: true)
            .frame(height: size)
            .padding(.top, 4)

            GeometryReader { proxy in
                Capsule().fill(fullColor ? NodePalette.track : Color.white.opacity(0.2))
                if let value = metric.value, redaction.isEmpty {
                    Capsule()
                        .fill(current && fullColor ? NodePalette.accent : muted)
                        .frame(width: proxy.size.width * CGFloat(value / 100))
                }
            }
            .frame(height: 3)
            .padding(.top, 8)
            .opacity(metric.value == nil ? 0 : 1)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(metric.spoken)
        .privacySensitive()
    }

    private func footer(_ snapshot: NodeSnapshot) -> some View {
        let model = current ? snapshot.modelOnline : nil
        return HStack(spacing: 0) {
            if let model {
                ViewThatFits(in: .horizontal) {
                    modelStatus(model, withIcon: true)
                    modelStatus(model, withIcon: false)
                }
            } else if !wide, let temperature = snapshot.gpuTemperature {
                heat(temperature, showLabel: false)
            }
            Spacer(minLength: 8)
            if !wide {
                time(snapshot).layoutPriority(1)
            } else if let temperature = snapshot.gpuTemperature {
                heat(temperature, showLabel: true)
            }
        }
        .foregroundStyle(muted)
        .lineLimit(1)
    }

    private func modelStatus(_ online: Bool, withIcon: Bool) -> some View {
        HStack(spacing: 4) {
            if withIcon {
                icon("experts").foregroundStyle(fullColor && online ? NodePalette.success : muted)
            }
            Text(online ? "模型就绪" : "模型离线")
                .font(.system(size: 11.5, weight: .medium))
                .foregroundStyle(ink)
        }
        .privacySensitive()
    }

    private func heat(_ temperature: Double, showLabel: Bool) -> some View {
        let degrees = Int(temperature.rounded())
        return HStack(spacing: 4) {
            icon("thermometer")
            Text((showLabel ? "GPU " : "") + "\(degrees)°C").font(NodeType.caption)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("GPU 温度 \(degrees) 摄氏度")
        .privacySensitive()
    }

    private func time(_ snapshot: NodeSnapshot) -> some View {
        Text(snapshot.sampledAt, style: .time)
            .font(NodeType.caption)
            .lineLimit(1)
            .accessibilityLabel("采样时间 \(snapshot.sampledAt.formatted(date: .omitted, time: .shortened))")
    }

    private func icon(_ name: String) -> some View {
        Image("node-" + name, bundle: .main)
            .renderingMode(.template)
            .resizable()
            .frame(width: 15, height: 15)
            .accessibilityHidden(true)
    }

    private var emptyState: some View {
        let symbol: String
        let text: String
        switch state {
        case .setup: (symbol, text) = ("server.rack", "连接工作站")
        case .paused: (symbol, text) = ("pause.circle", "点按管理连接")
        case .signIn: (symbol, text) = ("lock", "重新登录")
        default: (symbol, text) = ("exclamationmark.circle", "无法连接工作站")
        }
        return VStack(alignment: .leading, spacing: 6) {
            Spacer(minLength: 4)
            Image(systemName: symbol)
                .font(.system(size: 18, weight: .medium))
                .foregroundStyle(statusColor)
                .accessibilityHidden(true)
            Text(text)
                .font(.system(size: 13, weight: .semibold))
        }
    }
}
