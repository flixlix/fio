import FioKit
import SwiftUI

extension Need {
    static let order: [Need] = [.off, .job, .code]

    var title: String {
        switch self {
        case .off: "Something went off"
        case .job: "I need to switch something off"
        case .code: "What does a switch do?"
        }
    }

    var hint: String {
        switch self {
        case .off: "Find the switch that cut it"
        case .job: "For a repair or before drilling"
        case .code: "Tap it on the panel"
        }
    }

    var question: String {
        switch self {
        case .off: "What went off?"
        case .job: "What are you working on?"
        case .code: "Which switch?"
        }
    }

    var symbol: String {
        switch self {
        case .off: "bolt.slash"
        case .job: "wrench.and.screwdriver"
        case .code: "hand.tap"
        }
    }

    var thingsLead: String {
        switch self {
        case .off: "Tap what went off."
        case .job: "Tap what you’re working on."
        case .code: "Tap a thing to see its switch."
        }
    }

    func heading(for sw: Switch) -> String {
        switch self {
        case .off: sw.type == .main ? "Switch \(sw.code) back on" : "Flip \(sw.code) back up"
        case .job: "Switch off \(sw.code)"
        case .code: sw.code
        }
    }
}

struct NeedCard: View {
    let need: Need

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: need.symbol)
                .font(.system(size: 20, weight: .medium))
                .foregroundStyle(Color.fioAccent)
                .frame(width: 44, height: 44)
                .background(Color.fioAccent.opacity(0.12), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            VStack(alignment: .leading, spacing: 2) {
                Text(need.title).font(.fio(.body, .semibold))
                Text(need.hint).font(.fio(.subheadline)).foregroundStyle(.secondary)
            }
        }
        .padding(.vertical, 6)
        .accessibilityElement(children: .combine)
    }
}

struct NeedView: View {
    let need: Need

    var body: some View {
        if need == .code {
            TapSwitchView()
        } else {
            PickRoomView(need: need)
        }
    }
}

private struct PickRoomView: View {
    let need: Need
    @State private var query = ""

    var body: some View {
        SiteContent { index in
            List {
                if query.trimmingCharacters(in: .whitespaces).isEmpty {
                    rooms(index)
                } else {
                    SearchAnswers(need: need, query: query, index: index)
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle(need.question)
        .navigationBarTitleDisplayMode(.inline)
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: need == .off ? "Kitchen, oven, hall light…" : "Bathroom mirror light…")
        .autocorrectionDisabled()
        .textInputAutocapitalization(.never)
    }

    @ViewBuilder
    private func rooms(_ index: SiteIndex) -> some View {
        let floors = index.site.floors.filter { floor in
            floor.rooms.contains { index.contents(ofRoom: $0.id)?.breakers.isEmpty == false }
        }
        ForEach(floors) { floor in
            let rooms = floor.rooms.compactMap { index.contents(ofRoom: $0.id) }.filter { !$0.breakers.isEmpty }
            Section {
                ForEach(rooms, id: \.room.id) { contents in
                    NavigationLink(value: Route.things(need, roomID: contents.room.id)) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(contents.room.name).font(.fio(.body, .medium))
                            Text(Lookup.join(contents.breakers.flatMap(\.things).prefix(3).map(\.name)) + (contents.breakers.flatMap(\.things).count > 3 ? "…" : ""))
                                .font(.fio(.footnote))
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                        }
                    }
                }
            } header: {
                VStack(alignment: .leading, spacing: 10) {
                    if floor.id == floors.first?.id {
                        Text(need == .off ? "Which room went dark? Tap it." : "Which room is it in? Tap it.")
                            .font(.fio(.callout))
                            .foregroundStyle(Color(.secondaryLabel))
                            .textCase(nil)
                            .accessibilityRemoveTraits(.isHeader)
                    }
                    Text(index.site.floors.count > 1 ? floor.name : "Rooms")
                }
            }
        }
        let loose = index.breakers.flatMap { sw in sw.things.filter { index.room(id: $0.roomId) == nil }.map { (sw, $0) } }
        if !loose.isEmpty {
            Section("Not in a room") {
                ForEach(loose, id: \.1.id) { sw, thing in
                    NavigationLink(value: Route.answer(need, switchID: sw.id, thingIDs: [thing.id])) {
                        ThingLabel(room: nil, name: thing.name, symbol: thing.kind.symbol)
                    }
                }
            }
        }
    }
}

struct SearchAnswers: View {
    let need: Need
    let query: String
    let index: SiteIndex

    var body: some View {
        let results = index.search(query)
        if results.isEmpty {
            ContentUnavailableView.search(text: query)
                .listRowBackground(Color.clear)
        } else {
            let top = results.first.flatMap { result -> (SearchResult, Switch)? in
                guard case .sw(let id) = result.feed, let sw = index.sw(id: id) else { return nil }
                return (result, sw)
            }
            if let top {
                let sw = top.1
                let thingIDs = top.0.matches.compactMap(\.thingID)
                Section {
                    AnswerCard(need: need, sw: sw, thingIDs: thingIDs, index: index)
                    NavigationLink(value: Route.answer(need, switchID: sw.id, thingIDs: thingIDs)) {
                        Text("Everything on \(sw.code)").font(.fio(.body, .medium))
                    }
                } header: {
                    Text(results.count > 1 ? "Best match" : "Answer")
                }
            }
            let rest = top == nil ? results : Array(results.dropFirst())
            if !rest.isEmpty {
                Section(top == nil ? "Matches" : "Also matches") {
                    ForEach(rest) { result in
                        NavigationLink(value: route(for: result)) {
                            MatchRow(result: result, index: index)
                        }
                    }
                }
            }
            Section { SafetyNote() }
        }
    }

    private func route(for result: SearchResult) -> Route {
        switch result.feed {
        case .sw(let id): .answer(need, switchID: id, thingIDs: result.matches.compactMap(\.thingID))
        case .port(let cabinetID, let n): .port(cabinetID: cabinetID, n: n)
        }
    }
}

private struct MatchRow: View {
    let result: SearchResult
    let index: SiteIndex

    var body: some View {
        switch result.feed {
        case .sw(let id):
            if let sw = index.sw(id: id) {
                HStack(spacing: 12) {
                    CodeBadge(sw: sw, size: .small)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(result.matches.isEmpty ? index.title(of: sw) : Lookup.join(result.matches.map { [$0.room, $0.name].filter { !$0.isEmpty }.joined(separator: " · ") }))
                            .lineLimit(2)
                        Text(index.location(of: sw)).font(.fio(.footnote)).foregroundStyle(.secondary)
                    }
                }
            }
        case .port(let cabinetID, let n):
            HStack(spacing: 12) {
                CodeBadge(port: n, size: .small)
                VStack(alignment: .leading, spacing: 2) {
                    Text(index.title(ofPort: n, cabinetID: cabinetID))
                    Text(index.portLabel(n, cabinetID: cabinetID)).font(.fio(.footnote)).foregroundStyle(.secondary)
                }
            }
        }
    }
}

struct ThingsView: View {
    let need: Need
    let roomID: String

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                let things = contents.breakers.flatMap { breaker in breaker.things.map { (breaker.sw, $0) } }
                List {
                    Section {
                        ForEach(things, id: \.1.id) { sw, thing in
                            NavigationLink(value: Route.answer(need, switchID: sw.id, thingIDs: [thing.id])) {
                                HStack {
                                    ThingLabel(room: nil, name: thing.name, symbol: thing.kind.symbol)
                                    Spacer(minLength: 8)
                                    Text(sw.code)
                                        .font(.fio(.subheadline, .medium, mono: true))
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }
                    } header: {
                        Text(need.thingsLead)
                            .font(.fio(.callout))
                            .foregroundStyle(Color(.secondaryLabel))
                            .textCase(nil)
                            .accessibilityRemoveTraits(.isHeader)
                    }
                    if contents.breakers.count > 1 {
                        Section {
                            NavigationLink(value: Route.wholeRoom(need, roomID: roomID)) {
                                Label(need == .off ? "Everything in \(contents.room.name) went off" : "The whole room, like drilling a wall", systemImage: "square.dashed")
                            }
                        }
                    }
                }
                .listStyle(.insetGrouped)
                .navigationTitle(contents.room.name)
                .navigationBarTitleDisplayMode(.inline)
            } else {
                ContentUnavailableView("This room no longer exists", systemImage: "square.dashed")
            }
        }
    }
}

struct WholeRoomView: View {
    let need: Need
    let roomID: String

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                let thingIDs = contents.breakers.flatMap(\.things).map(\.id)
                switch index.likelyCause(of: contents.breakers.map(\.sw)) {
                case .one(let sw):
                    AnswerView(need: need, switchID: sw.id, thingIDs: thingIDs)
                case .shared(let rcd, _) where need == .off:
                    AnswerView(need: need, switchID: rcd.id, thingIDs: thingIDs)
                case .shared(_, let breakers), .several(let breakers):
                    SeveralSwitchesView(need: need, room: contents.room, breakers: breakers, index: index)
                case nil:
                    ContentUnavailableView("Nothing recorded in \(contents.room.name)", systemImage: "square.dashed")
                }
            }
        }
    }
}

private struct SeveralSwitchesView: View {
    let need: Need
    let room: Room
    let breakers: [Switch]
    let index: SiteIndex

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(need == .off ? "Check these \(breakers.count) switches" : "Switch off \(Lookup.join(breakers.map(\.code)))")
                        .fioHeading(.title)
                    Text(need == .off ? "\(room.name) is fed by \(breakers.count) switches. One of them is probably down." : "\(room.name) is fed by \(breakers.count) switches. Switch off all of them.")
                        .font(.fio(.body))
                        .foregroundStyle(.secondary)
                }
                ForEach(breakers) { sw in
                    if let panel = index.panel(of: sw) {
                        NavigationLink(value: Route.answer(need, switchID: sw.id, thingIDs: sw.things.filter { $0.roomId == room.id }.map(\.id))) {
                            VStack(alignment: .leading, spacing: 10) {
                                HStack(spacing: 12) {
                                    CodeBadge(sw: sw)
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(Lookup.feeds(sw)).font(.fio(.body, .medium)).foregroundStyle(.primary)
                                        Text(Position.sentence(sw, in: panel, panelCount: index.site.panels.count))
                                            .font(.fio(.subheadline))
                                            .foregroundStyle(.secondary)
                                    }
                                    Spacer(minLength: 0)
                                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                                }
                                RowStrip(panel: panel, row: sw.row, state: { $0.id == sw.id ? .off : .todo }, focus: sw.id, height: 44)
                                    .allowsHitTesting(false)
                            }
                            .padding(16)
                            .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }
                        .buttonStyle(.plain)
                    }
                }
                SafetyNote()
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle(room.name)
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct AnswerView: View {
    let need: Need
    let switchID: String
    var thingIDs: [String] = []

    @Environment(AppModel.self) private var model

    var body: some View {
        SiteContent { index in
            if let sw = index.sw(id: switchID) {
                let page = ScrollView {
                    VStack(alignment: .leading, spacing: 24) {
                        AnswerCard(need: need, sw: sw, thingIDs: thingIDs, index: index, isCard: false)
                        if need == .code || thingIDs.isEmpty {
                            FeedsList(sw: sw, index: index)
                        }
                        SafetyNote()
                    }
                    .padding(20)
                }
                .background(Color(.systemBackground))
                .navigationTitle(need == .code ? index.title(of: sw) : sw.code)
                .navigationBarTitleDisplayMode(.inline)
                if need == .code {
                    page
                } else {
                    page.flowBottomBar {
                        PrimaryButton(need == .job ? "It’s off" : "It’s back on") {
                            model.findPath = []
                        }
                        if let next = fallback(for: sw, in: index) {
                            Button("That didn’t work") {
                                model.findPath.append(.answer(need, switchID: next.id, thingIDs: thingIDs))
                            }
                            .font(.fio(.body))
                            .foregroundStyle(Color(.label))
                            .frame(maxWidth: .infinity, minHeight: 44)
                        }
                    }
                }
            } else {
                ContentUnavailableView("Not on this panel", systemImage: "questionmark.square.dashed")
            }
        }
        .toolbar { ShareSiteLinkButton(route: .sw(switchID)) }
    }

    private func fallback(for sw: Switch, in index: SiteIndex) -> Switch? {
        if sw.type == .breaker, let rcd = index.rcd(protecting: sw) { return rcd }
        guard sw.type != .main else { return nil }
        return index.panel(of: sw)?.switches.first { $0.type == .main }
    }
}

struct AnswerCard: View {
    let need: Need
    let sw: Switch
    let thingIDs: [String]
    let index: SiteIndex
    var isCard = true

    var body: some View {
        let panel = index.panel(of: sw)
        let rcd = index.rcd(protecting: sw)
        VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 8) {
                if let eyebrow {
                    Text(eyebrow).font(.fio(.subheadline)).foregroundStyle(.secondary)
                }
                Text(need.heading(for: sw)).fioHeading(.largeTitle)
                if let summary, need == .code || thingIDs.isEmpty {
                    Text(summary).font(.fio(.body))
                }
                if let panel {
                    Text(Position.sentence(sw, in: panel, panelCount: index.site.panels.count))
                        .font(.fio(.body))
                }
            }
            if let panel {
                VStack(alignment: .leading, spacing: 8) {
                    RowStrip(panel: panel, row: sw.row, state: { $0.id == sw.id ? .off : .todo }, focus: sw.id)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                    Text("\(Position.stepper(sw.row, of: max(1, panel.rowCount))) · \(panel.name)")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                }
            }
            if let meta { Text(meta).font(.fio(.subheadline)).foregroundStyle(.secondary) }
            switch sw.type {
            case .breaker:
                if !thingIDs.isEmpty {
                    AlsoCutsCard(others: others, index: index, title: need == .off ? "Also on \(sw.code)" : "This also turns off")
                }
                if need == .off, let rcd, let panel {
                    RcdCheckCard(sw: sw, rcd: rcd, panel: panel, index: index)
                }
            case .rcd:
                if need == .job {
                    AlsoCutsCard(others: index.breakers(protectedBy: sw).flatMap(\.things).filter { !thingIDs.contains($0.id) }, index: index)
                } else {
                    RcdResetCard(rcd: sw, index: index, expanded: need == .off)
                }
            case .main:
                Text("Cuts power to everything on this panel, the network cabinet too if it’s fed from here.")
                    .font(.fio(.callout))
                    .foregroundStyle(.secondary)
            case .other:
                EmptyView()
            }
        }
        .padding(.vertical, isCard ? 6 : 0)
    }

    private var eyebrow: String? {
        if need == .off, sw.type != .main, thingIDs.isEmpty { return "Most likely" }
        let picked = index.site.panels.flatMap(\.switches).flatMap(\.things).filter { thingIDs.contains($0.id) }
        guard let first = picked.first else { return nil }
        let names = picked.count == 1 ? first.name : Lookup.join(picked.map(\.name))
        guard let room = index.roomName(first.roomId) else { return names }
        return "\(names) · \(room)"
    }

    private var summary: String? {
        switch sw.type {
        case .breaker:
            let feeds = Lookup.feeds(sw)
            return feeds.isEmpty ? "Nothing recorded on it yet." : Position.capitalized(feeds) + "."
        case .rcd:
            return "Cuts \(index.range(of: sw)) together."
        case .main:
            return "The main switch."
        case .other:
            return sw.label.isEmpty ? nil : sw.label
        }
    }

    private var meta: String? {
        var parts: [String] = []
        if !sw.rating.isEmpty { parts.append(sw.rating) }
        if sw.type == .breaker, let rcd = index.rcd(protecting: sw), need != .off { parts.append("behind \(rcd.code)") }
        return parts.isEmpty || need != .code ? nil : parts.joined(separator: " · ")
    }

    private var others: [Thing] {
        guard !thingIDs.isEmpty else { return [] }
        return sw.things.filter { !thingIDs.contains($0.id) }
    }
}

struct AlsoCutsCard: View {
    let others: [Thing]
    let index: SiteIndex
    var title = "This also turns off"

    var body: some View {
        if others.isEmpty {
            Text("Nothing else is on this switch.")
                .font(.fio(.callout))
                .foregroundStyle(.secondary)
        } else {
            VStack(alignment: .leading, spacing: 0) {
                Text(title)
                    .font(.fio(.subheadline, .medium))
                    .foregroundStyle(.secondary)
                    .padding(.bottom, 4)
                ForEach(others) { thing in
                    HStack {
                        Text(thing.name)
                        Spacer()
                        if let room = index.roomName(thing.roomId) {
                            Text(room).foregroundStyle(.secondary)
                        }
                    }
                    .font(.fio(.body))
                    .padding(.vertical, 8)
                    Divider()
                }
            }
        }
    }
}

struct RcdCheckCard: View {
    let sw: Switch
    let rcd: Switch
    let panel: Panel
    let index: SiteIndex

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Is \(sw.code) still up?").font(.fio(.body, .semibold))
            Text("Then look at \(rcd.code), \(Position.nextTo(rcd, from: sw, in: panel)). If \(rcd.code) is down, it cut \(index.range(of: rcd)) together.")
                .font(.fio(.callout))
                .foregroundStyle(.secondary)
            ResetSteps(rcd: rcd, expanded: false)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct RcdResetCard: View {
    let rcd: Switch
    let index: SiteIndex
    let expanded: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("If \(rcd.code) is down, everything on \(index.range(of: rcd)) is off.")
                .font(.fio(.callout))
                .foregroundStyle(.secondary)
            ResetSteps(rcd: rcd, expanded: expanded)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct ResetSteps: View {
    let rcd: Switch
    @State private var isOpen: Bool

    init(rcd: Switch, expanded: Bool) {
        self.rcd = rcd
        _isOpen = State(initialValue: expanded)
    }

    var body: some View {
        DisclosureGroup(isExpanded: $isOpen) {
            VStack(alignment: .leading, spacing: 8) {
                ForEach(Array(steps.enumerated()), id: \.offset) { offset, step in
                    HStack(alignment: .firstTextBaseline, spacing: 10) {
                        Text("\(offset + 1).").font(.fio(.callout, .semibold)).monospacedDigit()
                        Text(step).font(.fio(.callout))
                    }
                }
            }
            .padding(.top, 8)
            .frame(maxWidth: .infinity, alignment: .leading)
        } label: {
            Text("How to reset \(rcd.code)").font(.fio(.body, .medium)).foregroundStyle(Color.fioAccent)
        }
    }

    private var steps: [String] {
        [
            "Switch off or unplug what you used last.",
            "Push \(rcd.code) all the way up.",
            "If it drops again straight away, leave it down and call an electrician."
        ]
    }
}

struct FeedsList: View {
    let sw: Switch
    let index: SiteIndex

    var body: some View {
        switch sw.type {
        case .breaker:
            let roomIDs = sw.things.map(\.roomId).reduce(into: [String?]()) { if !$0.contains($1) { $0.append($1) } }
            if !sw.things.isEmpty {
                GroupBox {
                    VStack(alignment: .leading, spacing: 14) {
                        ForEach(roomIDs, id: \.self) { roomID in
                            VStack(alignment: .leading, spacing: 8) {
                                roomTitle(roomID)
                                ForEach(sw.things.filter { $0.roomId == roomID }) { thing in
                                    ThingLabel(room: nil, name: thing.name, symbol: thing.kind.symbol)
                                }
                            }
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                } label: {
                    Text("Everything on \(sw.code)").font(.fio(.headline, .semibold))
                }
            }
            if let rcd = index.rcd(protecting: sw) {
                NavigationLink(value: Route.sw(rcd.id)) {
                    HStack(spacing: 12) {
                        CodeBadge(sw: rcd, size: .small)
                        Text("Behind \(rcd.code), which cuts \(index.range(of: rcd))").foregroundStyle(.primary)
                        Spacer(minLength: 0)
                        Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    }
                    .padding(14)
                    .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(.plain)
            }
        case .rcd:
            let protected = index.breakers(protectedBy: sw)
            if !protected.isEmpty {
                GroupBox {
                    VStack(alignment: .leading, spacing: 10) {
                        ForEach(protected) { breaker in
                            NavigationLink(value: Route.sw(breaker.id)) {
                                HStack(spacing: 12) {
                                    CodeBadge(sw: breaker, size: .small)
                                    Text(Lookup.feeds(breaker)).foregroundStyle(.primary).lineLimit(1)
                                    Spacer(minLength: 0)
                                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                                }
                            }
                            .buttonStyle(.plain)
                        }
                    }
                } label: {
                    Text("\(sw.code) cuts").font(.fio(.headline, .semibold))
                }
            }
        case .main, .other:
            EmptyView()
        }
    }

    @ViewBuilder
    private func roomTitle(_ roomID: String?) -> some View {
        let name = index.roomName(roomID) ?? "No room"
        if let roomID, index.room(id: roomID) != nil {
            NavigationLink(value: Route.room(roomID)) {
                HStack(spacing: 4) {
                    Text(name).font(.fio(.subheadline, .semibold))
                    Image(systemName: "chevron.right").font(.caption.weight(.semibold))
                }
                .foregroundStyle(.secondary)
            }
            .buttonStyle(.plain)
        } else {
            Text(name).font(.fio(.subheadline, .semibold)).foregroundStyle(.secondary)
        }
    }
}

struct TapSwitchView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        SiteContent { index in
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("Find the switch on your panel, then tap it here.")
                        .font(.fio(.callout))
                        .foregroundStyle(.secondary)
                    RowBrowser(site: index.site) { sw in
                        model.findPath.append(.sw(sw.id))
                    }
                }
                .padding(20)
            }
            .background(Color(.systemGroupedBackground))
        }
        .navigationTitle(Need.code.question)
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct RowBrowser: View {
    let site: Site
    let onPick: (Switch) -> Void

    @State private var panelID = ""
    @State private var row = 1

    private var panel: Panel? { site.panels.first { $0.id == panelID } ?? site.panels.first }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if site.panels.count > 1 {
                Picker("Panel", selection: $panelID) {
                    ForEach(site.panels) { Text($0.name).tag($0.id) }
                }
                .pickerStyle(.segmented)
            }
            if let panel {
                RowStepper(row: $row, count: max(1, panel.rowCount))
                RowStrip(
                    panel: panel,
                    row: row,
                    onTap: onPick
                )
                let switches = panel.switches.filter { $0.row == row }
                if switches.isEmpty {
                    Text("Nothing in this row yet.").font(.fio(.callout)).foregroundStyle(.secondary)
                } else {
                    VStack(spacing: 0) {
                        ForEach(switches) { sw in
                            Button { onPick(sw) } label: {
                                HStack(spacing: 12) {
                                    CodeBadge(sw: sw, size: .small)
                                    VStack(alignment: .leading, spacing: 1) {
                                        Text(rowTitle(sw)).foregroundStyle(.primary).lineLimit(1)
                                        Text(Position.capitalized(Position.words(sw, in: panel)))
                                            .font(.fio(.footnote))
                                            .foregroundStyle(.secondary)
                                    }
                                    Spacer(minLength: 0)
                                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                                }
                                .padding(.vertical, 10)
                                .padding(.horizontal, 14)
                                .contentShape(Rectangle())
                            }
                            .buttonStyle(.plain)
                            if sw.id != switches.last?.id {
                                Divider().padding(.leading, 66)
                            }
                        }
                    }
                    .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
            }
        }
        .onAppear {
            if panelID.isEmpty { panelID = site.panels.first?.id ?? "" }
        }
        .onChange(of: panelID) { row = 1 }
    }

    private func rowTitle(_ sw: Switch) -> String {
        switch sw.type {
        case .breaker:
            let feeds = Lookup.feeds(sw)
            return feeds.isEmpty ? "Nothing recorded yet" : feeds
        case .rcd: return sw.label.isEmpty ? "RCD" : sw.label
        case .main: return sw.label.isEmpty ? "Main switch" : sw.label
        case .other: return sw.label.isEmpty ? sw.type.title : sw.label
        }
    }
}
