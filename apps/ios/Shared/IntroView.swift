import SwiftUI

struct IntroView: View {
    let onReady: () -> Void
    let onExample: () -> Void

    @State private var page = 0

    private let pages: [IntroPage] = [
        IntroPage(
            art: .find, title: "Find your electrical panel",
            text: "The box with the switches. Often in a hallway, garage or basement."),
        IntroPage(
            art: .describe, title: "Show fio what’s inside",
            text: "Count the rows and tap in the switches. About 2 minutes."),
        IntroPage(
            art: .map, title: "Switch off, see what goes dark",
            text: "One switch at a time. fio writes it down and prints the labels."),
    ]

    var body: some View {
        VStack(spacing: 0) {
            TabView(selection: $page) {
                ForEach(pages.indices, id: \.self) { index in
                    IntroPageView(page: pages[index], isActive: page == index)
                        .tag(index)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))

            VStack(spacing: 20) {
                PageDots(count: pages.count, current: page)
                PrimaryButton(isLast ? "I’m at my panel" : "Next") {
                    if isLast {
                        onReady()
                    } else {
                        withAnimation(.fioSettle) { page += 1 }
                    }
                }
                .contentTransition(.opacity)
                .animation(.fioSettle, value: isLast)
                Button("Try with example data", action: onExample)
                    .font(.fio(.subheadline, .medium))
                    .foregroundStyle(Color.fioAccent)
                    .frame(minHeight: 44)
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 8)
        }
        .background(Color(.systemGroupedBackground))
    }

    private var isLast: Bool { page == pages.count - 1 }
}

private struct IntroPage {
    let art: IntroArt.Kind
    let title: String
    let text: String
}

private struct IntroPageView: View {
    let page: IntroPage
    let isActive: Bool

    var body: some View {
        VStack(spacing: 28) {
            Spacer(minLength: 0)
            IntroArt(kind: page.art, isActive: isActive)
                .frame(height: 200)
                .accessibilityHidden(true)
            VStack(spacing: 10) {
                Text(page.title)
                    .fioHeading(.title2)
                Text(page.text)
                    .font(.fio(.body))
                    .foregroundStyle(.secondary)
            }
            .multilineTextAlignment(.center)
            .accessibilityElement(children: .combine)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 32)
    }
}

private struct PageDots: View {
    let count: Int
    let current: Int

    var body: some View {
        HStack(spacing: 6) {
            ForEach(0..<count, id: \.self) { index in
                Capsule()
                    .fill(index == current ? Color.fioAccent : Color(.tertiaryLabel))
                    .frame(width: index == current ? 20 : 6, height: 6)
            }
        }
        .animation(.fioSettle, value: current)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Step \(current + 1) of \(count)")
    }
}
