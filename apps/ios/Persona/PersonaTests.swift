import XCTest

struct Step: Decodable {
    var n: Int
    var kind: String
    var x: Double?
    var y: Double?
    var text: String?
}

@MainActor
final class PersonaTests: XCTestCase {
    func testFollowSteps() throws {
        continueAfterFailure = true
        let app = XCUIApplication()
        if FileManager.default.fileExists(atPath: "/tmp/persona/home") { app.launchEnvironment["PERSONA_HOME"] = "1" }
        app.launch()
        let folder = URL(filePath: "/tmp/persona")
        var last = 0
        try shoot(folder, 0)
        while true {
            Thread.sleep(forTimeInterval: 0.2)
            guard let data = try? Data(contentsOf: folder.appending(path: "step.json")),
                let step = try? JSONDecoder().decode(Step.self, from: data), step.n != last
            else { continue }
            last = step.n
            if step.kind == "quit" { return }
            perform(step, app)
            Thread.sleep(forTimeInterval: 0.9)
            try shoot(folder, step.n)
        }
    }

    private func shoot(_ folder: URL, _ n: Int) throws {
        let png = XCUIScreen.main.screenshot().pngRepresentation
        try png.write(to: folder.appending(path: "shot-\(n).png"), options: .atomic)
    }

    private func perform(_ step: Step, _ app: XCUIApplication) {
        func point(_ x: Double, _ y: Double) -> XCUICoordinate {
            app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
        }
        let x = step.x ?? 0.5
        let y = step.y ?? 0.6
        switch step.kind {
        case "tap": point(x, y).tap()
        case "hold": point(x, y).press(forDuration: 1)
        case "down": point(x, y).press(forDuration: 0.05, thenDragTo: point(x, max(0.05, y - 0.4)))
        case "up": point(x, y).press(forDuration: 0.05, thenDragTo: point(x, min(0.95, y + 0.4)))
        case "left": point(x, y).press(forDuration: 0.05, thenDragTo: point(max(0.02, x - 0.55), y))
        case "right": point(x, y).press(forDuration: 0.05, thenDragTo: point(min(0.98, x + 0.55), y))
        case "back": point(0.005, 0.5).press(forDuration: 0.05, thenDragTo: point(0.8, 0.5))
        case "type" where app.keyboards.firstMatch.exists: app.typeText(step.text ?? "")
        case "relaunch":
            app.terminate()
            app.launch()
        default: break
        }
    }
}
