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
        print("SSH history checks passed")
    }
}
