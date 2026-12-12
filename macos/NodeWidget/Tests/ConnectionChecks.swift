import Foundation

// Runs without a signing identity, a server, or access to any user's keychain.
@main
enum ConnectionChecks {
    static func main() throws {
        typealias Settings = NodeStorage.Configuration
        let legacy = #"{"connection":{"backend":"homepage","origin":"https://node.example.ts.net"},"demo":false}"#
        let saved = try JSONDecoder().decode(Settings.self, from: Data(legacy.utf8))
        let server = try NodeConnection.origin(from: "https://node.example.ts.net")
        let connection = NodeConnection(origin: server, backend: .homepage)
        precondition(saved.activeConnection == connection)
        precondition(saved.canReuseCredentials(for: " https://NODE.example.ts.net:443/ "))
        for other in ["https://other.example.ts.net", "https://node.example.ts.net:8443",
                      "http://node.example.ts.net", "https://node.example.ts.net@other.example.ts.net",
                      "https://node.example.ts.net/path", "https://node.example.ts.net?redirect=1"] {
            precondition(!saved.canReuseCredentials(for: other))
        }
        var paused = saved
        paused.paused = true
        let encoded = try JSONEncoder().encode(paused)
        let reopened = try JSONDecoder().decode(Settings.self, from: encoded)
        precondition(reopened.activeConnection == nil && reopened.connection == connection)
        precondition(Settings(connection: reopened.connection).activeConnection == connection)
        precondition(Settings(connection: connection, demo: true).activeConnection == nil)
        precondition(!Settings().canReuseCredentials(for: server.absoluteString))
        precondition(Settings().activeConnection == nil)
        let payload = #"{"updated":100,"network":{"rx":2048,"tx":0},"tailscale":{"online":true}}"#
        let report = try JSONDecoder().decode(NetworkReport.self, from: Data(payload.utf8))
        precondition(report.network?.rx == 2048 && report.network?.tx == 0)
        precondition(report.tailscale?.online == true)
        precondition(report.fresh(at: Date(timeIntervalSince1970: 110)))
        precondition(!report.fresh(at: Date(timeIntervalSince1970: 161)))
        let absent = try JSONDecoder().decode(NetworkReport.self, from: Data(#"{"updated":101}"#.utf8))
        precondition(absent.network == nil && absent.tailscale == nil)
        precondition(NetworkReport.Rates.format(nil) == "—")
        precondition(NetworkReport.Rates.format(0) == "0 B/s")
        precondition(NetworkReport.Rates.format(-1) == "—")
        print("Saved connection and network checks passed")
    }
}
