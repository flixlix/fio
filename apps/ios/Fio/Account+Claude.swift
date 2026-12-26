import FioKit

extension Account {
    func read(_ photos: [PanelPhoto]) async throws -> PanelReading {
        try await signedIn { try await api.readPanel(photos) }
    }

    func translate(_ labels: [String], to language: String) async throws -> [String: String] {
        try await signedIn { try await api.translate(labels, to: language) }
    }
}
