import Foundation

private final class SameOriginSession: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
    // Login redirects are intentionally left to the caller. Credentials never follow a redirect.
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

final class NodeClient {
    let origin: URL
    private let cookieStorage: HTTPCookieStorage?
    private let session: URLSession

    init(origin: URL, cookies: [SessionCookie] = []) {
        self.origin = origin
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForRequest = 8
        configuration.timeoutIntervalForResource = 10
        configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
        configuration.urlCache = nil
        configuration.httpShouldSetCookies = true
        configuration.httpCookieAcceptPolicy = .onlyFromMainDocumentDomain
        cookieStorage = configuration.httpCookieStorage
        for entry in cookies where Self.matches(entry.domain, origin) {
            if let cookie = entry.makeCookie() { configuration.httpCookieStorage?.setCookie(cookie) }
        }
        session = URLSession(configuration: configuration, delegate: SameOriginSession(), delegateQueue: nil)
    }

    deinit { session.invalidateAndCancel() }

    var cookies: [SessionCookie] {
        (cookieStorage?.cookies(for: origin) ?? [])
            .filter { Self.matches($0.domain, origin) && Self.isSessionCookie($0.name) }
            .map(SessionCookie.init)
    }

    private static func matches(_ domain: String, _ origin: URL) -> Bool {
        domain.trimmingCharacters(in: CharacterSet(charactersIn: ".")).lowercased() == origin.host?.lowercased()
    }

    private static func isSessionCookie(_ name: String) -> Bool {
        if name == "node_session" { return true }
        return ["__Secure-next-auth.session-token", "next-auth.session-token"].contains {
            name == $0 || name.hasPrefix($0 + ".")
        }
    }

    private func request(_ path: String, form: [String: String]? = nil) async throws -> (Data, HTTPURLResponse) {
        guard let url = URL(string: origin.absoluteString + path) else { throw NodeError.invalidAddress }
        var request = URLRequest(url: url)
        request.mainDocumentURL = origin
        request.setValue("application/json, text/html;q=0.9", forHTTPHeaderField: "Accept")
        if let form {
            request.httpMethod = "POST"
            request.setValue("application/x-www-form-urlencoded; charset=utf-8", forHTTPHeaderField: "Content-Type")
            request.setValue(origin.absoluteString, forHTTPHeaderField: "Origin")
            request.httpBody = Self.encode(form)
        }

        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse, data.count <= 2 * 1024 * 1024 else {
            throw NodeError.invalidResponse
        }
        return (data, http)
    }

    static func encode(_ fields: [String: String]) -> Data {
        let unreserved = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")
        let query = fields.sorted { $0.key < $1.key }.map { key, value in
            (key.addingPercentEncoding(withAllowedCharacters: unreserved) ?? "") + "="
                + (value.addingPercentEncoding(withAllowedCharacters: unreserved) ?? "")
        }.joined(separator: "&")
        return Data(query.utf8)
    }

    private struct NextCSRF: Decodable { let csrfToken: String }

    func discoverAndLogin(password: String) async throws -> (NodeConnection, NodeSnapshot) {
        let (data, response) = try await request("/api/auth/csrf")
        if response.statusCode == 200,
           let csrf = try? JSONDecoder().decode(NextCSRF.self, from: data), !csrf.csrfToken.isEmpty {
            try await loginHomepage(password: password, csrf: csrf.csrfToken)
            let connection = NodeConnection(origin: origin, backend: .homepage)
            return (connection, try await telemetry(using: .homepage))
        }

        try await loginStandalone(password: password)
        let connection = NodeConnection(origin: origin, backend: .standalone)
        return (connection, try await telemetry(using: .standalone))
    }

    func login(password: String, using backend: NodeBackend) async throws {
        switch backend {
        case .homepage:
            let (data, response) = try await request("/api/auth/csrf")
            guard response.statusCode == 200,
                  let csrf = try? JSONDecoder().decode(NextCSRF.self, from: data) else { throw NodeError.unsupported }
            try await loginHomepage(password: password, csrf: csrf.csrfToken)
        case .standalone:
            try await loginStandalone(password: password)
        }
    }

    private func loginHomepage(password: String, csrf: String) async throws {
        let (_, response) = try await request("/api/auth/callback/credentials", form: [
            "password": password, "csrfToken": csrf, "callbackUrl": origin.absoluteString + "/", "json": "true"
        ])
        if response.statusCode == 429 || response.statusCode >= 500 { throw NodeError.unavailable }
        guard (200..<400).contains(response.statusCode) else { throw NodeError.authentication }
    }

    private func loginStandalone(password: String) async throws {
        let (data, response) = try await request("/login")
        guard response.statusCode == 200, let html = String(data: data, encoding: .utf8),
              let range = html.range(of: #"name="csrf"\s+value="[A-Za-z0-9_-]+""#, options: .regularExpression),
              let csrf = html[range].split(separator: "\"").last else {
            throw NodeError.unsupported
        }
        let (_, result) = try await request("/login", form: ["csrf": String(csrf), "password": password])
        if result.statusCode == 429 || result.statusCode >= 500 { throw NodeError.unavailable }
        guard (300..<400).contains(result.statusCode) else { throw NodeError.authentication }
    }

    private func telemetryData(using backend: NodeBackend) async throws -> Data {
        let (data, response) = try await request(backend.telemetryPath)
        if [301, 302, 303, 307, 308, 401, 403].contains(response.statusCode) { throw NodeError.authentication }
        guard response.statusCode == 200 else { throw NodeError.unavailable }
        return data
    }

    func networkReport(using backend: NodeBackend) async throws -> NetworkReport {
        let data = try await telemetryData(using: backend)
        return try JSONDecoder().decode(NetworkReport.self, from: data)
    }

    func telemetry(using backend: NodeBackend) async throws -> NodeSnapshot {
        let data = try await telemetryData(using: backend)
        guard let payload = try? JSONDecoder().decode(NodeTelemetry.self, from: data) else {
            throw NodeError.invalidResponse
        }
        return try payload.summary()
    }

    static func refresh(_ connection: NodeConnection) async throws -> NodeSnapshot {
        guard var credential = try NodeKeychain.load(for: connection.origin) else { throw NodeError.authentication }
        let client = NodeClient(origin: connection.origin, cookies: credential.cookies)
        let snapshot: NodeSnapshot
        do {
            snapshot = try await client.telemetry(using: connection.backend)
            credential.cookies = client.cookies
        } catch NodeError.authentication {
            guard NodeStorage.configuration().activeConnection == connection else { throw CancellationError() }
            let loginClient = NodeClient(origin: connection.origin)
            try await loginClient.login(password: credential.password, using: connection.backend)
            snapshot = try await loginClient.telemetry(using: connection.backend)
            credential.cookies = loginClient.cookies
        }
        if NodeStorage.configuration().activeConnection == connection,
           let saved = try NodeKeychain.load(for: connection.origin), saved.password == credential.password {
            try NodeKeychain.save(credential, for: connection.origin, allowInsert: false)
            try? NodeStorage.cache(snapshot, for: connection)
        }
        return snapshot
    }
}
