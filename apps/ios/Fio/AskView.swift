import FioKit
import SwiftUI

struct AskView: View {
    @Environment(AppModel.self) private var model
    @State private var questions: [Question] = []

    var body: some View {
        SiteContent { index in
            ScrollViewReader { proxy in
                List {
                    if index.breakers.allSatisfy(\.things.isEmpty) {
                        NothingMapped(index: index)
                    } else if questions.isEmpty {
                        Suggestions(index: index, onAsk: ask)
                    }
                    ForEach(questions) { question in
                        AnswerSection(question: question, index: index)
                    }
                }
                .listStyle(.insetGrouped)
                .scrollDismissesKeyboard(.interactively)
                .onChange(of: questions.last) { _, last in
                    guard let last else { return }
                    withAnimation(.fioSettle) { proxy.scrollTo(last.id, anchor: .top) }
                }
            }
            .safeAreaInset(edge: .bottom) { Composer(onAsk: ask) }
        }
        .navigationTitle("Ask")
        .onChange(of: model.siteID) { questions = [] }
    }

    private func ask(_ text: String) {
        questions.append(Question(text: text))
    }
}

private struct Question: Identifiable, Equatable {
    let id = UUID()
    let text: String
}

private struct Suggestions: View {
    let index: SiteIndex
    let onAsk: (String) -> Void

    var body: some View {
        Section("Try asking") {
            ForEach(examples, id: \.self) { example in
                Button(example) { onAsk(example) }
                    .tint(.primary)
            }
        }
    }

    private var examples: [String] {
        index.breakers.compactMap(\.things.first).prefix(3).map { thing in
            let place = [index.roomName(thing.roomId), thing.name].compactMap { $0 }.joined(separator: " ")
            return "Which switch turns off the \(place)?"
        }
    }
}

private struct AnswerSection: View {
    let question: Question
    let index: SiteIndex

    var body: some View {
        let answers = index.answer(question: question.text)
        Section {
            Text(
                answers.isEmpty
                    ? "\(index.spokenAnswer([])) Try naming a room or a light." : index.spokenAnswer(answers))
            ForEach(answers.prefix(3), id: \.breaker.id) { answer in
                NavigationLink(
                    value: Route.answer(switchID: answer.breaker.id, thingIDs: answer.matches.map(\.id))
                ) {
                    HStack(spacing: 12) {
                        CodeBadge(sw: answer.breaker, size: .small)
                        Text(Lookup.join(answer.matches.map(\.name)))
                    }
                }
            }
        } header: {
            Text(question.text)
                .font(.fio(.headline, .semibold))
                .foregroundStyle(.primary)
                .textCase(nil)
        }
        .id(question.id)
    }
}

private struct Composer: View {
    let onAsk: (String) -> Void
    @State private var draft = ""

    private var trimmed: String { draft.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        HStack(spacing: 8) {
            TextField("Which switch turns off…", text: $draft)
                .submitLabel(.send)
                .onSubmit(send)
                .frame(minHeight: 44)
            Button("Send", systemImage: "arrow.up.circle.fill", action: send)
                .labelStyle(.iconOnly)
                .font(.title)
                .frame(minWidth: 44, minHeight: 44)
                .disabled(trimmed.isEmpty)
        }
        .padding(.leading, 18)
        .padding(.trailing, 4)
        .background(.regularMaterial, in: Capsule())
        .padding(.horizontal, 20)
        .padding(.bottom, 8)
    }

    private func send() {
        guard !trimmed.isEmpty else { return }
        onAsk(trimmed)
        draft = ""
    }
}
