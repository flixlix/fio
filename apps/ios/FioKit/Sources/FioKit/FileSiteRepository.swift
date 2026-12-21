import Foundation

public actor FileSiteRepository: SiteRepository {
    private let directory: URL
    private let now: @Sendable () -> Date

    public init(directory: URL, now: @escaping @Sendable () -> Date = Date.init) {
        self.directory = directory
        self.now = now
    }

    public func list() async throws -> [SiteSummary] {
        try sites().map(SiteSummary.init).sorted { $0.updatedAt > $1.updatedAt }
    }

    public func get(_ id: SiteID) async throws -> Site? {
        try read(id)
    }

    private func read(_ id: SiteID) throws -> Site? {
        let url = file(for: id)
        guard FileManager.default.fileExists(atPath: url.path) else { return nil }
        return try JSONDecoder().decode(Site.self, from: Data(contentsOf: url))
    }

    public func save(_ site: Site) async throws -> Site {
        var saved = site
        saved.version = max(try read(site.id)?.version ?? 0, site.version) + 1
        saved.updatedAt = now().formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true))
        try write(saved)
        return saved
    }

    public func remove(_ id: SiteID) async throws {
        let url = file(for: id)
        guard FileManager.default.fileExists(atPath: url.path) else { return }
        try FileManager.default.removeItem(at: url)
    }

    public func write(_ site: Site) throws {
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        try JSONEncoder().encode(site).write(to: file(for: site.id), options: .atomic)
    }

    func replace(_ expected: Site, with site: Site) async throws -> Bool {
        guard try read(expected.id) == expected else { return false }
        try write(site)
        return true
    }

    public func removeAll() throws {
        guard FileManager.default.fileExists(atPath: directory.path) else { return }
        try FileManager.default.removeItem(at: directory)
    }

    private func sites() throws -> [Site] {
        guard FileManager.default.fileExists(atPath: directory.path) else { return [] }
        let files = try FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil)
        return files.filter { $0.pathExtension == "json" }.compactMap { url in
            try? JSONDecoder().decode(Site.self, from: Data(contentsOf: url))
        }
    }

    private func file(for id: SiteID) -> URL {
        let name =
            id.addingPercentEncoding(withAllowedCharacters: .alphanumerics.union(CharacterSet(charactersIn: "-_")))
            ?? id
        return directory.appendingPathComponent("\(name).json")
    }
}
