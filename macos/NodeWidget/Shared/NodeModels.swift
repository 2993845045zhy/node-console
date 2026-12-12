import Foundation

enum NodeBackend: String, Codable {
    case standalone
    case homepage

    var telemetryPath: String {
        switch self {
        case .standalone: return "/api/telemetry"
        case .homepage: return "/api/widgets/customapi?index=4"
        }
    }
}

struct NodeConnection: Codable, Equatable {
    let origin: URL
    let backend: NodeBackend

    static func origin(from text: String) throws -> URL {
        guard let components = URLComponents(string: text.trimmingCharacters(in: .whitespacesAndNewlines)),
              components.scheme?.lowercased() == "https",
              let host = components.host, !host.isEmpty,
              components.user == nil, components.password == nil,
              components.query == nil, components.fragment == nil,
              components.path.isEmpty || components.path == "/",
              components.port.map({ (1...65535).contains($0) }) ?? true else {
            throw NodeError.invalidAddress
        }

        var normalized = URLComponents()
        normalized.scheme = "https"
        normalized.host = host.lowercased()
        normalized.port = components.port == 443 ? nil : components.port
        guard let url = normalized.url else { throw NodeError.invalidAddress }
        return url
    }
}

struct NodeSnapshot: Codable {
    let cpu: Double?
    let gpu: Double?
    let memory: Double?
    let disk: Double?
    let modelOnline: Bool?
    let gpuTemperature: Double?
    let sampledAt: Date

    static func sample(at date: Date = .now) -> Self {
        Self(cpu: 23, gpu: 38, memory: 56,
             disk: 44, modelOnline: true, gpuTemperature: 52, sampledAt: date)
    }

    var expiredAt: Date { sampledAt.addingTimeInterval(45 * 60) }

    static func percent(_ value: Double?) -> Double? {
        guard let value, value.isFinite else { return nil }
        return min(max(value, 0), 100)
    }
}

struct NodeTelemetry: Decodable {
    struct Resource: Decodable { let percent: Double? }
    struct Graphic: Decodable {
        let utilization: Double?
        let temperature: Double?
    }
    struct Disk: Decodable {
        let path: String?
        let system: Bool?
        let mounted: Bool?
        let percent: Double?
    }
    struct Model: Decodable { let online: Bool? }

    let updated: Double
    let cpu: Resource?
    let ram: Resource?
    let gpu: [Graphic]?
    let disks: [Disk]?
    let model: Model?

    func summary(receivedAt: Date = .now) throws -> NodeSnapshot {
        guard updated.isFinite, updated > 0, updated <= receivedAt.timeIntervalSince1970 + 300 else {
            throw NodeError.invalidResponse
        }
        guard cpu != nil || ram != nil || gpu != nil || disks != nil else {
            throw NodeError.invalidResponse
        }
        let systemDisk = disks?.first { $0.system == true || $0.path == "/" }
        let temperature = gpu?.first?.temperature
        return NodeSnapshot(
            cpu: NodeSnapshot.percent(cpu?.percent),
            gpu: NodeSnapshot.percent(gpu?.first?.utilization),
            memory: NodeSnapshot.percent(ram?.percent),
            disk: systemDisk?.mounted == false ? nil : NodeSnapshot.percent(systemDisk?.percent),
            modelOnline: model?.online,
            gpuTemperature: temperature.flatMap { (0...150).contains($0) ? $0 : nil },
            sampledAt: Date(timeIntervalSince1970: updated)
        )
    }
}

enum NodeError: LocalizedError {
    case invalidAddress, authentication, unsupported, unavailable, invalidResponse, storage
    case keychain(OSStatusValue)

    // Keep the model independent of Security so its parsing can be tested separately.
    typealias OSStatusValue = Int32

    var errorDescription: String? {
        switch self {
        case .invalidAddress: return "请输入 Node 的完整 HTTPS 地址，例如 https://node.example.ts.net。"
        case .authentication: return "Node 未接受登录。请检查控制台密码后重试。"
        case .unsupported: return "该地址没有可用的 Node 密码登录页面。"
        case .unavailable: return "暂时无法读取 Node 遥测，请检查服务和网络。"
        case .invalidResponse: return "Node 响应格式无效，或主机时间偏差过大。"
        case .storage: return "无法打开共享容器。请检查 Xcode 签名团队和 App Groups。"
        case .keychain(let status): return "钥匙串访问失败（\(status)），请检查签名与共享权限。"
        }
    }
}

enum NodeWidgetState: Equatable {
    case setup, live, stale, offline, signIn, demo, paused

    var label: String {
        switch self {
        case .setup: return "待连接"
        case .live: return "在线"
        case .stale: return "历史数据"
        case .offline: return "暂不可达"
        case .signIn: return "需登录"
        case .demo: return "演示"
        case .paused: return "已暂停"
        }
    }
}

// Read only the network fields from the existing telemetry response.
struct NetworkReport: Decodable {
    struct Rates: Decodable {
        let rx: Double?
        let tx: Double?

        static func format(_ rate: Double?) -> String {
            guard let rate, rate.isFinite, rate >= 0 else { return "—" }
            if rate >= 1_000_000 { return String(format: "%.1f MB/s", rate / 1_000_000) }
            if rate >= 1000 { return String(format: "%.1f KB/s", rate / 1000) }
            return String(format: "%.0f B/s", rate)
        }
    }

    struct Tailnet: Decodable {
        let online: Bool?
        let ip: String?
    }
    let network: Rates?
    let tailscale: Tailnet?
    let updated: Double

    func fresh(at time: Date) -> Bool {
        (-30...60).contains(time.timeIntervalSince1970 - updated)
    }
}
