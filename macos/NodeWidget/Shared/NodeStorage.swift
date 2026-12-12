import Foundation
import Security

enum NodeStorage {
    struct Configuration: Codable {
        var connection: NodeConnection?
        var demo = false
        // Missing in the first release. Existing installations should resume automatically.
        var paused: Bool?

        var activeConnection: NodeConnection? {
            demo || paused == true ? nil : connection
        }

        func canReuseCredentials(for address: String) -> Bool {
            guard let origin = connection?.origin else { return false }
            return (try? NodeConnection.origin(from: address)) == origin
        }
    }

    private struct CachedSnapshot: Codable {
        let origin: URL
        let snapshot: NodeSnapshot
    }

    static var group: String? {
        guard let value = Bundle.main.object(forInfoDictionaryKey: "NodeSharedGroup") as? String,
              !value.hasPrefix("."), !value.contains("$("), !value.isEmpty else { return nil }
        return value
    }

    private static func directory() throws -> URL {
        guard let group, let folder = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) else {
            throw NodeError.storage
        }
        return folder
    }

    static func configuration() -> Configuration {
        (try? read(Configuration.self, file: "connection.json")) ?? Configuration()
    }

    static func setConfiguration(_ configuration: Configuration) throws {
        try write(configuration, file: "connection.json")
    }

    static func cached(for connection: NodeConnection) -> NodeSnapshot? {
        guard let cached = try? read(CachedSnapshot.self, file: "snapshot.json"),
              cached.origin == connection.origin else { return nil }
        return cached.snapshot
    }

    static func cache(_ snapshot: NodeSnapshot, for connection: NodeConnection) throws {
        try write(CachedSnapshot(origin: connection.origin, snapshot: snapshot), file: "snapshot.json")
    }

    private static func read<T: Decodable>(_ type: T.Type, file: String) throws -> T {
        let url = try directory().appendingPathComponent(file)
        return try JSONDecoder().decode(type, from: Data(contentsOf: url))
    }

    private static func write<T: Encodable>(_ value: T, file: String) throws {
        let url = try directory().appendingPathComponent(file)
        try JSONEncoder().encode(value).write(to: url, options: .atomic)
    }

    static func clearSnapshot() {
        guard let url = try? directory().appendingPathComponent("snapshot.json") else { return }
        try? FileManager.default.removeItem(at: url)
    }
}

struct SessionCookie: Codable {
    let name: String
    let value: String
    let domain: String
    let path: String
    let expires: Date?
    let secure: Bool

    init(_ cookie: HTTPCookie) {
        name = cookie.name
        value = cookie.value
        domain = cookie.domain
        path = cookie.path
        expires = cookie.expiresDate
        secure = cookie.isSecure
    }

    func makeCookie() -> HTTPCookie? {
        if let expires, expires <= .now { return nil }
        var properties: [HTTPCookiePropertyKey: Any] = [
            .name: name, .value: value, .domain: domain, .path: path
        ]
        if secure { properties[.secure] = "TRUE" }
        if let expires { properties[.expires] = expires }
        return HTTPCookie(properties: properties)
    }
}

struct NodeCredential: Codable {
    var password: String
    var cookies: [SessionCookie] = []
}

enum NodeKeychain {
    private static func query(for origin: URL) throws -> [String: Any] {
        guard let group = NodeStorage.group else { throw NodeError.storage }
        return [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "Node Console Dashboard",
            kSecAttrAccount as String: origin.absoluteString,
            kSecAttrAccessGroup as String: group,
            kSecUseDataProtectionKeychain as String: true
        ]
    }

    static func load(for origin: URL) throws -> NodeCredential? {
        var request = try query(for: origin)
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        let status = SecItemCopyMatching(request as CFDictionary, &result)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let data = result as? Data else { throw NodeError.keychain(status) }
        return try JSONDecoder().decode(NodeCredential.self, from: data)
    }

    static func save(_ credential: NodeCredential, for origin: URL, allowInsert: Bool = true) throws {
        var request = try query(for: origin)
        let update = [kSecValueData as String: try JSONEncoder().encode(credential)]
        let status = SecItemUpdate(request as CFDictionary, update as CFDictionary)
        if status == errSecSuccess { return }
        guard status == errSecItemNotFound else { throw NodeError.keychain(status) }
        // An in-flight widget refresh must never recreate a forgotten password.
        guard allowInsert else { return }
        request.merge(update) { _, new in new }
        request[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let result = SecItemAdd(request as CFDictionary, nil)
        guard result == errSecSuccess else { throw NodeError.keychain(result) }
    }

    static func remove(for origin: URL) throws {
        let status = SecItemDelete(try query(for: origin) as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else {
            throw NodeError.keychain(status)
        }
    }
}
