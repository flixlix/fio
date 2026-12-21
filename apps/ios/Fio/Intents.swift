import AppIntents
import FioKit
import Foundation

enum CurrentSite {
    static func index() async throws -> SiteIndex {
        let repository = await Account.shared.repository
        let sites = try await repository.list()
        let preferred = UserDefaults.standard.string(forKey: StorageKeys.lastSiteID)
        guard let id = sites.first(where: { $0.id == preferred })?.id ?? sites.first?.id,
            let site = try await repository.get(id)
        else {
            throw FioIntentError.noSite
        }
        return SiteIndex(site)
    }
}

enum FioIntentError: Error, CustomLocalizedStringResourceConvertible {
    case noSite
    case notFound

    var localizedStringResource: LocalizedStringResource {
        switch self {
        case .noSite: "There's no panel in fio yet."
        case .notFound: "That light or socket isn't on the panel anymore."
        }
    }
}

struct ThingEntity: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation { "Light or socket" }
    static var defaultQuery: ThingQuery { ThingQuery() }

    let id: String
    let switchID: String
    let switchCode: String
    let room: String
    let name: String

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(room) \(name)", subtitle: "\(switchCode)")
    }

    static func all(in index: SiteIndex) -> [ThingEntity] {
        index.breakers.flatMap { sw in
            sw.things.map { thing in
                ThingEntity(
                    id: thing.id,
                    switchID: sw.id,
                    switchCode: sw.code,
                    room: index.roomName(thing.roomId) ?? "",
                    name: thing.name
                )
            }
        }
    }
}

struct ThingQuery: EntityStringQuery {
    func entities(for identifiers: [ThingEntity.ID]) async throws -> [ThingEntity] {
        let wanted = Set(identifiers)
        return ThingEntity.all(in: try await CurrentSite.index()).filter { wanted.contains($0.id) }
    }

    func entities(matching string: String) async throws -> [ThingEntity] {
        let index = try await CurrentSite.index()
        let all = ThingEntity.all(in: index)
        let hits = index.search(string).flatMap { result in
            result.matches.compactMap { entry in all.first { $0.id == entry.thingID } }
        }
        if !hits.isEmpty { return hits }
        return index.answer(question: string).flatMap { answer in
            answer.matches.compactMap { thing in all.first { $0.id == thing.id } }
        }
    }

    func suggestedEntities() async throws -> [ThingEntity] {
        ThingEntity.all(in: try await CurrentSite.index())
    }
}

struct FindBreakerIntent: AppIntent {
    static let title: LocalizedStringResource = "Find the breaker"
    static var description: IntentDescription? {
        IntentDescription("Tells you which breaker to switch off for a light, socket or appliance.")
    }

    @Parameter(title: "Light or socket")
    var thing: ThingEntity

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let index = try await CurrentSite.index()
        guard let breaker = index.sw(id: thing.switchID),
            let match = breaker.things.first(where: { $0.id == thing.id })
        else { throw FioIntentError.notFound }
        let answer = BreakerAnswer(breaker: breaker, rcd: index.rcd(protecting: breaker), matches: [match])
        return .result(dialog: "\(index.spokenAnswer([answer]))")
    }
}

struct AskBreakerIntent: AppIntent {
    static let title: LocalizedStringResource = "Ask which breaker"
    static var description: IntentDescription? {
        IntentDescription("Answers questions like \"which breaker is the kitchen light?\" from your panel.")
    }

    @Parameter(title: "Question", requestValueDialog: "What do you want to work on?")
    var question: String

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let index = try await CurrentSite.index()
        return .result(dialog: "\(index.spokenAnswer(index.answer(question: question)))")
    }
}

struct FioShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: FindBreakerIntent(),
            phrases: [
                "Which breaker is the \(\.$thing) in \(.applicationName)",
                "Which breaker is \(\.$thing) on in \(.applicationName)",
                "Find the breaker for \(\.$thing) in \(.applicationName)",
            ],
            shortTitle: "Find a breaker",
            systemImageName: "bolt"
        )
        AppShortcut(
            intent: AskBreakerIntent(),
            phrases: [
                "Ask \(.applicationName) which breaker to switch off",
                "Which breaker in \(.applicationName)",
            ],
            shortTitle: "Ask about a breaker",
            systemImageName: "questionmark.bubble"
        )
    }
}
