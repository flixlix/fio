import AppIntents
import FioKit
import Foundation

enum CurrentSite {
    static func index() async throws -> SiteIndex {
        let repository = AppDependencies.repository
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

struct CircuitPointEntity: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation { "Light or socket" }
    static var defaultQuery: CircuitPointQuery { CircuitPointQuery() }

    let id: String
    let moduleID: String
    let moduleCode: String
    let room: String
    let name: String

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(room) \(name)", subtitle: "\(moduleCode)")
    }

    static func all(in index: SiteIndex) -> [CircuitPointEntity] {
        index.breakers.flatMap { module in
            module.points.map { point in
                CircuitPointEntity(
                    id: point.id,
                    moduleID: module.id,
                    moduleCode: module.code,
                    room: index.roomName(point.roomId) ?? "",
                    name: point.name
                )
            }
        }
    }
}

struct CircuitPointQuery: EntityStringQuery {
    func entities(for identifiers: [CircuitPointEntity.ID]) async throws -> [CircuitPointEntity] {
        let wanted = Set(identifiers)
        return CircuitPointEntity.all(in: try await CurrentSite.index()).filter { wanted.contains($0.id) }
    }

    func entities(matching string: String) async throws -> [CircuitPointEntity] {
        let index = try await CurrentSite.index()
        let all = CircuitPointEntity.all(in: index)
        let hits = index.search(string).flatMap { result in
            result.matches.compactMap { entry in all.first { $0.id == entry.pointID } }
        }
        if !hits.isEmpty { return hits }
        return index.answer(question: string).flatMap { answer in
            answer.matches.compactMap { point in all.first { $0.id == point.id } }
        }
    }

    func suggestedEntities() async throws -> [CircuitPointEntity] {
        CircuitPointEntity.all(in: try await CurrentSite.index())
    }
}

struct FindBreakerIntent: AppIntent {
    static let title: LocalizedStringResource = "Find the breaker"
    static var description: IntentDescription? {
        IntentDescription("Tells you which breaker to switch off for a light, socket or appliance.")
    }

    @Parameter(title: "Light or socket")
    var point: CircuitPointEntity

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let index = try await CurrentSite.index()
        guard let breaker = index.module(id: point.moduleID),
            let match = breaker.points.first(where: { $0.id == point.id })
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
                "Which breaker is the \(\.$point) in \(.applicationName)",
                "Which breaker is \(\.$point) on in \(.applicationName)",
                "Find the breaker for \(\.$point) in \(.applicationName)",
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
