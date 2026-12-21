import { describe, expect, it } from "vite-plus/test"

import { changesetErrors } from "./changesets.ts"

function changeset(head: string, body: string): string {
  return `---\n${head}\n---\n\n${body}\n`
}

describe(changesetErrors, () => {
  it.each([
    changeset(
      '"web": minor',
      "Print labels for every breaker in a panel at once."
    ),
    changeset(
      "web: patch",
      "Share links open on the panel you shared, not the site."
    ),
    changeset(
      '"web": major',
      "Share links made before today stop working.\n\nCreate a new share link from the panel menu."
    ),
    "---\n---\n",
  ])("accepts %j", (text) => {
    expect(changesetErrors(text)).toStrictEqual([])
  })

  it.each([
    [
      changeset('"@workspace/ui": patch', "Buttons look sharper on phones."),
      "not versioned",
    ],
    [changeset('"web": tiny', "Buttons look sharper on phones."), "not patch"],
    [changeset('"web": patch', ""), "one sentence"],
    [changeset('"web": patch', "Fix `applyOps` ordering."), "No code"],
    [
      changeset('"web": patch', "Speed up loadSite on slow phones."),
      "code name",
    ],
    [
      changeset('"web": patch', "Faster start in apps/web on phones."),
      "file path",
    ],
    [
      changeset('"web": patch', "Refactor the breaker list component."),
      "developer word",
    ],
    [
      changeset('"web": patch', "Fixes a bug with the panel view."),
      "Too vague",
    ],
    [changeset('"web": patch', "Various improvements to labels."), "Too vague"],
    [changeset('"web": patch', "Labels."), "too short"],
    [changeset('"web": patch', "labels print in colour now."), "capital"],
    [changeset('"web": patch', "Labels print in colour now"), "full stop"],
    [
      changeset('"web": patch', `Labels ${"print ".repeat(20)}now.`),
      "characters",
    ],
    [
      changeset(
        '"web": minor',
        "Labels print in colour.\n\nAlso the breaker list scrolls."
      ),
      "one line",
    ],
    ["Labels print in colour.", "front matter"],
  ])("rejects %j", (text, reason) => {
    expect(changesetErrors(text).join("\n")).toContain(reason)
  })
})
