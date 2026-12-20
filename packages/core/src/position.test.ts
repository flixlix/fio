import { describe, expect, it } from "vite-plus/test"

import {
  feedsInWords,
  nextTo,
  ordinal,
  positionInWords,
  rowInWords,
} from "./position"
import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"
import type { PanelIndex } from "./site-types"

function seedPanel(): PanelIndex {
  const [panel] = buildSiteIndex(createSeedSite()).panels
  if (!panel) throw new Error("seed has no panel")
  return panel
}

function moduleOf(panel: PanelIndex, code: string) {
  const found = panel.modules.find((m) => m.code === code)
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
    expect(rowInWords(1, 1)).toBe("the row")
    expect(rowInWords(2, 2)).toBe("bottom row")
    expect(rowInWords(2, 3)).toBe("middle row")
    expect(rowInWords(5, 8)).toBe("row 5 of 8")
  })

  it("counts switches by module from the nearer side", () => {
    const panel = seedPanel()
    expect(positionInWords(panel, moduleOf(panel, "Q1"))).toBe(
      "top row, far left"
    )
    expect(positionInWords(panel, moduleOf(panel, "F1"))).toBe(
      "top row, 4th from the left"
    )
    expect(positionInWords(panel, moduleOf(panel, "F2"))).toBe(
      "top row, 3rd from the right"
    )
    expect(positionInWords(panel, moduleOf(panel, "F4"))).toBe(
      "top row, far right"
    )
    expect(positionInWords(panel, moduleOf(panel, "F14"))).toBe(
      "bottom row, 3rd from the left"
    )
  })

  it("points from one switch to another", () => {
    const panel = seedPanel()
    const f1 = moduleOf(panel, "F1")
    expect(nextTo(panel, f1, moduleOf(panel, "FI1"))).toBe(
      "right next to it on the left"
    )
    expect(nextTo(panel, moduleOf(panel, "F4"), moduleOf(panel, "FI1"))).toBe(
      "4 to the left"
    )
    expect(nextTo(panel, f1, moduleOf(panel, "FI2"))).toBe(
      "middle row, far left"
    )
  })

  it("says what a switch feeds", () => {
    const panel = seedPanel()
    expect(feedsInWords(moduleOf(panel, "F1"))).toBe("Kitchen sockets")
    const unnamed = { ...moduleOf(panel, "F1"), label: "" }
    expect(feedsInWords(unnamed)).toMatch(/ and /u)
    expect(feedsInWords({ ...unnamed, points: [] })).toBe("")
  })
})
