import FioKit

enum Flow: Hashable, Identifiable {
    case setup(SiteID?)
    case mapping(SiteID)
    case mapNext(SiteID, SwitchRef? = nil)
    case addThing(SiteID, roomID: String)
    case rooms(SiteID)

    var id: String {
        switch self {
        case .setup(let site): "setup-\(site ?? "new")"
        case .mapping(let site): "mapping-\(site)"
        case .mapNext(let site, let ref): "map-next-\(site)-\(ref?.switchId ?? "")"
        case .addThing(let site, let roomID): "add-thing-\(site)-\(roomID)"
        case .rooms(let site): "rooms-\(site)"
        }
    }

    var siteID: SiteID? {
        switch self {
        case .setup(let site): site
        case .mapping(let site), .mapNext(let site, _), .addThing(let site, _), .rooms(let site): site
        }
    }
}
