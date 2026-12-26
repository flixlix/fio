import FioKit
import Foundation

extension Account {
    func read(_ photos: [PanelPhoto]) async throws -> PanelReading {
        try await Task.sleep(for: .seconds(3))
        guard let url = Bundle.main.url(forResource: "persona-reading", withExtension: "json") else {
            throw CancellationError()
        }
        return try JSONDecoder().decode(PanelReading.self, from: Data(contentsOf: url))
    }

    func translate(_ labels: [String], to language: String) async throws -> [String: String] {
        try await signedIn { try await api.translate(labels, to: language) }
    }
}
