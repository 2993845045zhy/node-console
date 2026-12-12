import SwiftUI
import WidgetKit

struct NodeEntry: TimelineEntry {
    let date: Date
    let snapshot: NodeSnapshot?
    let state: NodeWidgetState
    let url: URL?
}

struct NodeProvider: TimelineProvider {
    func placeholder(in context: Context) -> NodeEntry {
        NodeEntry(date: .now, snapshot: .sample(), state: .demo, url: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (NodeEntry) -> Void) {
        if context.isPreview {
            completion(placeholder(in: context))
            return
        }
        let configuration = NodeStorage.configuration()
        if configuration.demo {
            completion(placeholder(in: context))
        } else if configuration.paused == true {
            completion(NodeEntry(date: .now, snapshot: nil, state: .paused, url: nil))
        } else if let connection = configuration.connection {
            let snapshot = NodeStorage.cached(for: connection)
            let state: NodeWidgetState = snapshot.map { $0.expiredAt > .now ? .live : .stale } ?? .offline
            completion(NodeEntry(date: .now, snapshot: snapshot, state: state, url: connection.origin))
        } else {
            completion(NodeEntry(date: .now, snapshot: nil, state: .setup, url: nil))
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<NodeEntry>) -> Void) {
        let configuration = NodeStorage.configuration()
        if configuration.demo {
            completion(Timeline(entries: [placeholder(in: context)], policy: .never))
            return
        }
        if configuration.paused == true {
            let paused = NodeEntry(date: .now, snapshot: nil, state: .paused, url: nil)
            completion(Timeline(entries: [paused], policy: .never))
            return
        }
        guard let connection = configuration.connection else {
            completion(Timeline(entries: [NodeEntry(date: .now, snapshot: nil, state: .setup, url: nil)],
                                policy: .never))
            return
        }

        Task {
            let snapshot: NodeSnapshot?
            let state: NodeWidgetState
            do {
                let fresh = try await NodeClient.refresh(connection)
                snapshot = fresh
                state = fresh.expiredAt > .now ? .live : .stale
            } catch NodeError.authentication {
                snapshot = NodeStorage.cached(for: connection)
                state = .signIn
            } catch {
                let cached = NodeStorage.cached(for: connection)
                snapshot = cached
                state = cached == nil ? .offline : .stale
            }

            guard NodeStorage.configuration().activeConnection == connection else {
                getTimeline(in: context, completion: completion)
                return
            }
            let now = Date()
            var entries = [NodeEntry(date: now, snapshot: snapshot, state: state, url: connection.origin)]
            if let snapshot, state == .live, snapshot.expiredAt > now {
                entries.append(NodeEntry(date: snapshot.expiredAt, snapshot: snapshot, state: .stale, url: connection.origin))
            }
            let interval: TimeInterval = state == .signIn ? 60 * 60 : 15 * 60
            completion(Timeline(entries: entries, policy: .after(now.addingTimeInterval(interval))))
        }
    }
}

struct NodeWidgetView: View {
    let entry: NodeEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        NodeCard(snapshot: entry.snapshot, state: entry.state, wide: family == .systemMedium)
            .containerBackground(for: .widget) { NodeCardBackground() }
            .widgetURL(entry.state == .signIn ? Self.configureURL : (entry.url ?? Self.configureURL))
    }

    private static let configureURL = URL(string: "node-console-widget://settings")
}

@main struct NodeWidget: Widget {
    static let kind = "NodeConsoleWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: Self.kind, provider: NodeProvider()) { entry in
            NodeWidgetView(entry: entry)
        }
        .configurationDisplayName("Node 工作站")
        .description("查看服务器在线状态、资源占用和本地模型。")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}
