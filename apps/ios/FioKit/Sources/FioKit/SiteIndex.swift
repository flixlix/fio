import Foundation

public struct SiteIndex: Sendable {
    public let site: Site
    public let layouts: [PanelLayout]
    public let switches: [Switch]
    public let entries: [Entry]

    private let switchByID: [String: Switch]
    private let panelIDBySwitchID: [String: String]
    private let switchIDByKey: [String: String]
    private let keyBySwitchID: [String: String]
    let feederIDs: [String: String]
    let fedByID: [String: [Switch]]
    private let roomByID: [String: RoomRef]

    public init(_ site: Site) {
        self.site = site
        layouts = site.panels.map(PanelLayout.init)
        switches = site.panels.flatMap(\.switches)

        switchByID = Dictionary(switches.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        panelIDBySwitchID = Dictionary(
            site.panels.flatMap { panel in panel.switches.map { ($0.id, panel.id) } },
            uniquingKeysWith: { first, _ in first })

        feederIDs = site.feederIDs
        fedByID = Dictionary(grouping: switches.filter { $0.feederId != nil }, by: { $0.feederId ?? "" })

        var codeCounts: [String: Int] = [:]
        for sw in switches { codeCounts[FioText.slug(sw.code), default: 0] += 1 }
        var idByKey: [String: String] = [:]
        var keyByID: [String: String] = [:]
        for sw in switches {
            var key = FioText.slug(sw.code)
            if key.isEmpty || codeCounts[key, default: 0] > 1 {
                key = "s-" + FioText.slug(sw.id)
            }
            idByKey[key] = sw.id
            keyByID[sw.id] = key
        }
        switchIDByKey = idByKey
        keyBySwitchID = keyByID

        roomByID = Dictionary(
            site.floors.flatMap { floor in floor.rooms.map { ($0.id, RoomRef(room: $0, floor: floor)) } },
            uniquingKeysWith: { first, _ in first })
        let rooms = roomByID

        entries = switches.flatMap { sw in
            sw.things.map { thing in
                let ref = thing.roomId.flatMap { rooms[$0] }
                let room = ref?.room.name ?? ""
                let words = FioText.words(
                    [room, thing.name, ref?.floor.name ?? "", thing.kind.searchWords, sw.code, sw.label, sw.rating]
                        .joined(separator: " "))
                return Entry(
                    room: room, name: thing.name, switchID: sw.id, thingID: thing.id,
                    haystack: words.joined(separator: " "), words: Set(words))
            }
        }
    }

    public var named: [Switch] { switches.filter { $0.things.isEmpty && !$0.panelWords.isEmpty } }

    public func sw(id: String) -> Switch? { switchByID[id] }

    public func sw(key: String) -> Switch? {
        switchIDByKey[key.lowercased()].flatMap { switchByID[$0] }
    }

    public func key(for sw: Switch) -> String { keyBySwitchID[sw.id] ?? "s-" + FioText.slug(sw.id) }

    public func panel(of sw: Switch) -> Panel? {
        panelIDBySwitchID[sw.id].flatMap { id in site.panels.first { $0.id == id } }
    }

    public func location(of sw: Switch) -> String {
        guard let panel = panel(of: sw) else { return "Row \(sw.row)" }
        let words = Position.words(sw, in: panel)
        guard site.panels.count > 1 else { return Position.capitalized(words) }
        return "\(panel.name), \(words)"
    }

    public func room(id: String?) -> RoomRef? { id.flatMap { roomByID[$0] } }

    public func roomName(_ id: String?) -> String? { room(id: id)?.room.name }

    public func contents(ofRoom id: String) -> RoomContents? {
        guard let ref = roomByID[id] else { return nil }
        let breakers = switches.compactMap { sw -> RoomContents.Breaker? in
            let things = sw.things.filter { $0.roomId == id }
            return things.isEmpty ? nil : RoomContents.Breaker(sw: sw, things: things)
        }
        return RoomContents(room: ref.room, floor: ref.floor, breakers: breakers)
    }
}
