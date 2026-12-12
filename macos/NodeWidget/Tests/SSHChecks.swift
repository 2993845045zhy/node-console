import Foundation

@main
enum SSHChecks {
    static func main() {
        let now = Date()
        func sample(_ age: Double, _ ms: Int?, first: Bool = false) -> SSHReading {
            SSHReading(at: now.addingTimeInterval(-age), milliseconds: ms, startsRun: first)
        }
        let stats = SSHStats([sample(90000, nil), sample(150, 10), sample(120, nil),
                              sample(90, nil), sample(60, 30), sample(30, nil), sample(0, 20)], now: now)
        precondition(stats.readings.count == 6 && stats.outages == 2)
        precondition(stats.average == 20 && stats.successRate == 50 && stats.downSeconds == 90)
        precondition(stats.minutes[59] == false && stats.minutes[0] == nil)
        let gap = SSHStats([sample(900, 42), sample(300, nil), sample(60, 10),
                            sample(30, nil, first: true), sample(0, 20, first: true)], now: now)
        precondition(gap.outages == 0 && gap.downSeconds == 0)
        let empty = SSHStats([], now: now)
        precondition(empty.average == nil && empty.successRate == nil)
        precondition(TailProbe.target("node.example.ts.net") != nil)
        precondition(TailProbe.target("100.64.0.1") != nil)
        precondition(TailProbe.target("100.128.0.1") == nil)
        precondition(TailProbe.target("example.com") == nil)
        precondition(TailProbe.target("-c.ts.net") == nil)
        precondition(TailProbe("direct 24ms")?.route == "直连")
        precondition(TailProbe("DERP(tok) 132ms")?.route == "DERP 中继 · TOK")
        precondition(TailProbe("peer 1.2s")?.ms == 1200)
        precondition(TailProbe("direct 500µs")?.ms == 0.5)
        precondition(TailProbe("timeout") == nil)
        print("SSH and Tailscale checks passed")
    }
}
