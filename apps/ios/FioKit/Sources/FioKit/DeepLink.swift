import Foundation

public struct DeepLink: Hashable, Sendable {
    public static let scheme = "fio"
    public static let universalHost = "app.usefio.app"
    public static let universalHosts: Set<String> = [universalHost, "usefio.app", "www.usefio.app"]
    static let sitePathPrefixes: Set<String> = ["s", "site"]

    public var site: SiteID
    public var key: String?

    public init(site: SiteID, key: String? = nil) {
        self.site = site
        self.key = key.map { $0.lowercased() }
    }

    public static func parse(_ string: String) -> DeepLink? {
        URL(string: string.trimmingCharacters(in: .whitespacesAndNewlines)).flatMap(parse)
    }

    public static func parse(_ url: URL) -> DeepLink? {
        guard let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
            let scheme = components.scheme?.lowercased()
        else { return nil }

        var segments = components.path.split(separator: "/").map(String.init)
        switch scheme {
        case DeepLink.scheme:
            if let host = components.host, !host.isEmpty { segments.insert(host, at: 0) }
        case "https", "http":
            guard let host = components.host?.lowercased(), universalHosts.contains(host) else { return nil }
        default:
            return nil
        }

        guard segments.count >= 2, sitePathPrefixes.contains(segments[0].lowercased()) else { return nil }
        let site = segments[1].removingPercentEncoding ?? segments[1]
        guard !site.isEmpty else { return nil }

        var key = segments.dropFirst(2).last
        if let fragment = components.fragment, !fragment.isEmpty { key = fragment }
        return DeepLink(site: site, key: key)
    }

    public var universalURL: URL {
        var components = URLComponents()
        components.scheme = "https"
        components.host = DeepLink.universalHost
        components.path = "/s/" + site + (key.map { "/" + $0 } ?? "")
        return components.url!
    }

    public var appURL: URL {
        var components = URLComponents()
        components.scheme = DeepLink.scheme
        components.host = "site"
        components.path = "/" + site + (key.map { "/" + $0 } ?? "")
        return components.url!
    }
}
