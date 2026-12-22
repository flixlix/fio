import { describe, expect, it } from "vite-plus/test"

import { newPanel, newSite, newSwitch } from "./actions"
import { answerFor } from "./ask"
import { buildSiteIndex } from "./site-index"
import { createSeedSite } from "./seed"

const home = buildSiteIndex(createSeedSite())

function emptyPanel() {
  const site = newSite("Home", { panel: false, cabinet: false })
  site.panels = [
    {
      ...newPanel(),
      switches: [newSwitch("A1", 1), newSwitch("A2", 1, { label: "Spare" })],
    },
  ]
  return buildSiteIndex(site)
}

describe(answerFor, () => {
  it("says where a switch is in words", () => {
    expect(answerFor(home, "F1")).toContain("top row, 4th from the left")
  })

  it("says so when nothing is recorded on a switch", () => {
    expect(answerFor(emptyPanel(), "A1")).toContain(
      "**A1** (far left): nothing recorded on it yet."
    )
  })

  it("names a spare", () => {
    expect(answerFor(emptyPanel(), "A2")).toContain(
      "(2nd from the left): Spare."
    )
  })

  it.each([
    "My hair dryer smells burnt, who do I call?",
    "there are sparks at the dishwasher",
  ])("puts safety first for “%s”", (question) => {
    const answer = answerFor(home, question)
    expect(answer).toContain("call an electrician")
    expect(answer).not.toContain("F13")
  })

  it.each(["everything is dark upstairs", "the lights went out", "no power"])(
    "explains the RCDs for “%s”",
    (question) => {
      expect(answerFor(home, question)).toContain("push it all the way up")
    }
  )

  it("still finds a light by name", () => {
    expect(answerFor(home, "how do I turn off the oven")).toContain("**F4**")
  })
})
