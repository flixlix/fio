import { describe, expect, it } from "vite-plus/test"

import {
  feedsInWords,
  nextTo,
  ordinal,
  positionInWords,
  rowInWords,
} from "./position"
import type { Site } from "./schema"
import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"
import type { PanelIndex } from "./site-types"

function withFullTopRow(site: Site): Site {
  return {
    ...site,
    panels: site.panels.map((panel) => ({
      ...panel,
      slotsPerRow: panel.switches
        .filter((sw) => sw.row === 1)
        .reduce((sum, sw) => sum + sw.slots, 0),
    })),
  }
}

function seedPanel(change = (site: Site) => site): PanelIndex {
  const [panel] = buildSiteIndex(change(createSeedSite())).panels
  if (!panel) throw new Error("seed has no panel")
  return panel
}

function switchOf(panel: PanelIndex, code: string) {
  const found = panel.switches.find((m) => m.code === code)
  if (!found) throw new Error(`no ${code}`)
  return found
}

describe("position in words", () => {
  it("writes ordinals", () => {
    expect(
      [1, 2, 3, 4, 11, 12, 13, 21, 22, 112].map((n) => ordinal(n))
    ).toStrictEqual([
      "1st",
      "2nd",
      "3rd",
      "4th",
      "11th",
      "12th",
      "13th",
      "21st",
      "22nd",
      "112th",
    ])
  })

  it("names rows for small panels and counts them for big ones", () => {
    expect(rowInWords(1, 1)).toBe("")
    expect(rowInWords(2, 2)).toBe("bottom row")
    expect(rowInWords(2, 3)).toBe("middle row")
    expect(rowInWords(5, 8)).toBe("row 5 of 8")
  })

  it("counts from the left while a row has free slots", () => {
    const panel = seedPanel()
    expect(positionInWords(panel, switchOf(panel, "Q1"))).toBe(
      "top row, far left"
    )
    expect(positionInWords(panel, switchOf(panel, "F1"))).toBe(
      "top row, 4th from the left"
    )
    expect(positionInWords(panel, switchOf(panel, "F14"))).toBe(
      "bottom row, 3rd from the left"
    )
  })

  it("counts a full row from the nearer side", () => {
    const panel = seedPanel(withFullTopRow)
    expect(positionInWords(panel, switchOf(panel, "F1"))).toBe(
      "top row, 4th from the left"
    )
    expect(positionInWords(panel, switchOf(panel, "F2"))).toBe(
      "top row, 3rd from the right"
    )
    expect(positionInWords(panel, switchOf(panel, "F4"))).toBe(
      "top row, far right"
    )
  })

  it("things from one switch to another", () => {
    const panel = seedPanel()
    const f1 = switchOf(panel, "F1")
    expect(nextTo(panel, f1, switchOf(panel, "FI1"))).toBe(
      "right next to it on the left"
    )
    expect(nextTo(panel, switchOf(panel, "F4"), switchOf(panel, "FI1"))).toBe(
      "4 to the left"
    )
    expect(nextTo(panel, f1, switchOf(panel, "FI2"))).toBe(
      "middle row, far left"
    )
  })

  it("says what a switch feeds", () => {
    const panel = seedPanel()
    expect(feedsInWords(switchOf(panel, "F1"))).toBe("Kitchen sockets")
    const unnamed = { ...switchOf(panel, "F1"), label: "" }
    expect(feedsInWords(unnamed)).toMatch(/ and /u)
    expect(feedsInWords({ ...unnamed, things: [] })).toBe("")
  })
})
