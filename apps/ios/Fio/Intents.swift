import AppIntents
import FioKit
import Foundation

enum CurrentSite {
    static func index() async throws -> SiteIndex {
        let repository = AppDependencies.repository
        let sites = try await repository.sites()
        let preferred = UserDefaults.standard.string(forKey: StorageKeys.lastSiteID)
        guard let id = sites.first(where: { $0.id == preferred })?.id ?? sites.first?.id else {
            throw FioIntentError.noSite
        }
        return SiteIndex(try await repository.snapshot(of: id))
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
            module.points.enumerated().map { offset, point in
                CircuitPointEntity(
                    id: "\(module.id)#\(offset)",
                    moduleID: module.id,
                    moduleCode: module.code,
                    room: point.room,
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
            result.matches.compactMap { entry -> CircuitPointEntity? in
                guard case .module(let id) = entry.feed else { return nil }
                return all.first { $0.moduleID == id && $0.room == entry.room && $0.name == entry.name }
            }
        }
        if !hits.isEmpty { return hits }
        let answers = index.answer(question: string)
        return answers.flatMap { answer in
            answer.matches.compactMap { point in
                all.first { $0.moduleID == answer.breaker.id && $0.room == point.room && $0.name == point.name }
            }
        }
    }

    func suggestedEntities() async throws -> [CircuitPointEntity] {
        CircuitPointEntity.all(in: try await CurrentSite.index())
    }
}

struct FindBreakerIntent: AppIntent {
    static let title: LocalizedStringResource = "Find the breaker"
    static var description: IntentDescription {
        IntentDescription("Tells you which breaker to switch off for a light, socket or appliance.")
    }

    @Parameter(title: "Light or socket")
    var point: CircuitPointEntity

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let index = try await CurrentSite.index()
        guard let breaker = index.module(id: point.moduleID) else { throw FioIntentError.notFound }
        let answer = BreakerAnswer(
            breaker: breaker,
            rcd: index.rcd(protecting: breaker),
            matches: [Point(room: point.room, name: point.name, kind: .light)]
        )
        return .result(dialog: "\(index.spokenAnswer([answer]))")
    }
}

struct AskBreakerIntent: AppIntent {
    static let title: LocalizedStringResource = "Ask which breaker"
    static var description: IntentDescription {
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
                "Find the breaker for \(\.$point) in \(.applicationName)"
            ],
            shortTitle: "Find a breaker",
            systemImageName: "bolt"
        )
        AppShortcut(
            intent: AskBreakerIntent(),
            phrases: [
                "Ask \(.applicationName) which breaker to switch off",
                "Which breaker in \(.applicationName)"
            ],
            shortTitle: "Ask about a breaker",
            systemImageName: "questionmark.bubble"
        )
    }
}
