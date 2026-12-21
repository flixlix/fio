import Foundation

public struct SyncStatus: Hashable, Sendable {
    public var waiting: Int
    public var offline: Bool
    public var signedOut: Bool
    public var problem: String?

    public init(waiting: Int = 0, offline: Bool = false, signedOut: Bool = false, problem: String? = nil) {
        self.waiting = waiting
        self.offline = offline
        self.signedOut = signedOut
        self.problem = problem
    }
}

public actor SyncedSiteRepository: SiteRepository {
    private let api: FioAPI
    private let cache: FileSiteRepository
    private let outboxURL: URL
    private var outbox: [SiteID]
    private var current = SyncStatus()
    private var draining: Task<Void, Never>?

    public init(api: FioAPI, directory: URL, now: @escaping @Sendable () -> Date = Date.init) {
        self.api = api
        cache = FileSiteRepository(directory: directory.appendingPathComponent("sites"), now: now)
        outboxURL = directory.appendingPathComponent("outbox.json")
        outbox = (try? JSONDecoder().decode([SiteID].self, from: Data(contentsOf: outboxURL))) ?? []
    }

    public func status() -> SyncStatus {
        var status = current
        status.waiting = outbox.count
        return status
    }

    public func list() async throws -> [SiteSummary] {
        await flush()
        do {
            let remote = try await api.listSites()
            connected()
            let known = Set(remote.map(\.id))
            for cached in try await cache.list() where !known.contains(cached.id) && !outbox.contains(cached.id) {
                try await cache.remove(cached.id)
            }
            let waiting = try await cache.list().filter { !known.contains($0.id) }
            return (remote + waiting).sorted { $0.updatedAt > $1.updatedAt }
        } catch FioAPIError.offline {
            current.offline = true
            return try await cache.list()
        } catch FioAPIError.signedOut {
            current.signedOut = true
            return try await cache.list()
        }
    }

    public func get(_ id: SiteID) async throws -> Site? {
        if outbox.contains(id) { return try await cache.get(id) }
        do {
            guard let remote = try await api.getSite(id) else {
                try await cache.remove(id)
                return nil
            }
            connected()
            if !outbox.contains(id) { try await cache.write(remote) }
            return try await cache.get(id)
        } catch FioAPIError.offline {
            current.offline = true
            return try await cache.get(id)
        } catch FioAPIError.signedOut {
            current.signedOut = true
            return try await cache.get(id)
        }
    }

    public func save(_ site: Site) async throws -> Site {
        let saved = try await cache.save(site)
        enqueue(saved.id)
        await flush()
        return try await cache.get(saved.id) ?? saved
    }

    public func remove(_ id: SiteID) async throws {
        do {
            try await api.deleteSite(id)
        } catch FioAPIError.server(let status, _, _) where status == FioAPIError.notFound {
        }
        outbox.removeAll { $0 == id }
        persistOutbox()
        try await cache.remove(id)
    }

    public func flush() async {
        if let draining {
            await draining.value
            return
        }
        let task = Task { await drain() }
        draining = task
        await task.value
        draining = nil
    }

    public func forget() async throws {
        outbox = []
        current = SyncStatus()
        try await cache.removeAll()
        if FileManager.default.fileExists(atPath: outboxURL.path) {
            try FileManager.default.removeItem(at: outboxURL)
        }
    }

    private func drain() async {
        while let id = outbox.first {
            guard let site = try? await cache.get(id) else {
                dequeue(id)
                continue
            }
            do {
                let stored = try await upload(site)
                connected()
                current.problem = nil
                dequeue(id)
                if try await !cache.replace(site, with: stored) { enqueue(id) }
            } catch FioAPIError.offline {
                current.offline = true
                return
            } catch FioAPIError.signedOut {
                current.signedOut = true
                return
            } catch FioAPIError.server(let status, _, _) where status == FioAPIError.tooManyRequests {
                return
            } catch {
                current.problem = "Couldn’t sync \(site.name): \(error.localizedDescription)"
                dequeue(id)
            }
        }
    }

    private func connected() {
        current.offline = false
        current.signedOut = false
    }

    private func upload(_ site: Site) async throws -> Site {
        do {
            return try await api.replaceSite(site)
        } catch FioAPIError.server(let status, _, _) where status == FioAPIError.notFound {
            return try await api.createSite(site)
        }
    }

    private func enqueue(_ id: SiteID) {
        guard !outbox.contains(id) else { return }
        outbox.append(id)
        persistOutbox()
    }

    private func dequeue(_ id: SiteID) {
        outbox.removeAll { $0 == id }
        persistOutbox()
    }

    private func persistOutbox() {
        try? FileManager.default.createDirectory(
            at: outboxURL.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? JSONEncoder().encode(outbox).write(to: outboxURL, options: .atomic)
    }
}
