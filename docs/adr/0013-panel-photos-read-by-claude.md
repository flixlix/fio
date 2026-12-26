# 0013: Claude reads a panel photo and the person checks it

Status: Accepted, 2026-12-26. Supersedes the AI and photos parts of [0010](0010-out-of-scope-for-v1.md) for this feature only ([#9](https://github.com/flixlix/fio/issues/9)).

## Context

Typing in a panel is the longest part of setup. A photo already shows the rows, the switches and often the labels. A wrong label is worse than a missing one, because someone relies on it to switch off the right circuit.

## Decision

- `POST /api/v1/panel-readings` takes one photo of the panel and up to two of its label list. The Worker sends them to the Claude API once (`packages/photo`). They are not stored, logged or sent to Sentry.
- The answer is a proposal, not an edit. Nothing is saved until the person taps Save on one page with the photo and every label. Changed 2026-12-26: it used to ask about each row and each doubt, and people confirmed without looking.
- Doubts are part of the answer: each switch can be unsure about its width or its label, and a label Claude can't read stays empty. The server also compares each width with the switch's place in the photo and marks the ones that don't fit.
- The model is Claude Opus 5.6, not the Haiku 0010 suggested for text: this is a rare request where small print decides whether it helps. `pnpm photo-score` measures any model against real photos. On nine photos of four real panels, read three times each on 2026-12-26, Opus got no label wrong and left 6 of 297 empty, at 5.1 cents a reading. Sonnet 5.6 got 8 wrong or incomplete, all marked unsure, at 3.3 cents. Haiku 5.5 got 58 wrong or incomplete, 8 of them not marked, at 0.3 cents.
- Signed-in people only: 20 photos per person and 500 in total a month, counted in `photo_readings`. Failed readings are given back.
- What feeds what is not guessed. That stays with mapping.

## Consequences

- Anthropic is a new processor on the privacy page and keeps API data for up to 30 days.
- Without `ANTHROPIC_API_KEY` the route answers 503 and setup works by hand. Previews run without it.
- The photo step is on iPhone only. The web can use the same route later.
