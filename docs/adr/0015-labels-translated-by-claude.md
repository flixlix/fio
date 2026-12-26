# 0015: Claude translates labels and the person saves them

Status: Accepted, 2026-12-26. Supersedes the AI part of [0010](0010-out-of-scope-for-v1.md) for this feature only.

## Context

Labels read from a photo stay in the language of the panel ([0013](0013-panel-photos-read-by-claude.md)). Someone who doesn't speak it would have to translate each one by hand.

## Decision

- `POST /api/v1/label-translations` takes the labels and a language and returns them in the same order. It gets nothing else about the home, and nothing is stored, logged or sent to Sentry.
- The answer is a proposal, like a photo reading. fio shows the old label under each new one, and nothing changes until the person saves.
- The model is Claude Haiku 5.5. The text is short, the person checks it, and a whole panel costs well under a cent.
- fio's own labels, "Nothing found" and "Spare", are never sent, because the apps read a meaning from those exact words.
- If one label comes back empty or missing, the whole translation fails, so nothing is skipped without a word.
- Signed-in people only: 50 translations per person and 5,000 in total a month, counted in `label_translations`. Failed ones are given back.
- Capitalizing labels needs no model and happens on the device.

## Consequences

- The labels in fio can differ from the words written on the panel. The codes stay the link between the two.
- "Reserva" translated to English becomes "Spare", which fio reads as a switch with nothing on it.
- Without `ANTHROPIC_API_KEY` the route answers 503. Editing and capitalizing still work.
- The web and the iPhone use the same route. The rules for what is sent live twice: `label-edits.ts` in core and `LabelEdits` in FioKit.
