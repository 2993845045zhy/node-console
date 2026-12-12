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
        print("Saved connection checks passed")
    }
}
