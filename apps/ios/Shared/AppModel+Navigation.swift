extension AppModel {
    func push(_ route: Route) {
        openPath.append(route)
    }

    var openPath: [Route] {
        get { self[keyPath: openPathKey] }
        set { self[keyPath: openPathKey] = newValue }
    }

    private var openPathKey: ReferenceWritableKeyPath<AppModel, [Route]> {
        if usesSingleStack { return \.findPath }
        return switch tab {
        case .find: \.findPath
        case .panel: \.panelPath
        case .ask: \.askPath
        }
    }

    func resetNavigation() {
        findPath = []
        panelPath = []
        askPath = []
        query = ""
    }
}
