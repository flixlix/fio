import FioKit

extension AppModel {
    func addExample() async {
        do {
            let saved = try await repository.save(SeedData.home)
            sites = try await repository.list()
            flow = nil
            await select(site: saved.id)
        } catch {
            siteProblem = "Couldn’t add the example: \(error.localizedDescription)"
        }
    }
}
