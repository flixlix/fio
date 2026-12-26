import { describe, expect, it } from "vite-plus/test"

import { newPanel, newSite, newSwitch, newThing } from "./actions"
import { siteStats } from "./derive"
import {
  codesInWords,
  cutsPower,
  feedMarks,
  feedersOf,
  powerPath,
  sharedFeeder,
} from "./feeds"
import { siteIssues } from "./issues"
import { feedsInWords } from "./position"
import type { Site } from "./schema"
import { buildSiteIndex } from "./site-index"
import { must } from "./testing"
import { unmappedSwitches } from "./unmapped"

const main = newSwitch("A1", 1, { type: "main" })
const wide = newSwitch("A2", 1, { type: "breaker" })
const oven = newSwitch("A3", 1, {
  type: "breaker",
  rcdId: wide.id,
  things: [newThing("Oven", "appliance")],
})
const toGarage = newSwitch("A4", 1, { type: "breaker", rcdId: wide.id })
const garageMain = newSwitch("B1", 1, { type: "main", rcdId: toGarage.id })
const door = newSwitch("B2", 1, {
  type: "breaker",
  things: [newThing("Garage door", "appliance")],
})

function site(): Site {
  return {
    ...newSite("Home", { panel: false }),
    panels: [
      { ...newPanel("Main"), switches: [main, wide, oven, toGarage] },
      { ...newPanel("Garage"), switches: [garageMain, door] },
    ],
  }
}

function looped(): Site {
  const home = structuredClone(site())
  for (const sw of home.panels.flatMap((panel) => panel.switches)) {
    if (sw.id === wide.id) sw.rcdId = toGarage.id
  }
  return home
}

const find = (home: Site, code: string) =>
  must(buildSiteIndex(home).byKey.get(code))

describe("what feeds what", () => {
  it("follows the power up through another panel", () => {
    const index = buildSiteIndex(site())
    const path = powerPath(index, must(index.byKey.get("B2")))
    expect(path.map((sw) => sw.code)).toStrictEqual(["B1", "A4", "A2", "A1"])
  })

  it("needs no type to know a switch feeds others", () => {
    const sw = find(site(), "A2")
    expect(cutsPower(sw)).toBe(true)
    expect(feedsInWords(sw)).toBe("Feeds A3 and A4")
  })

  it("finds the nearest switch that feeds them all", () => {
    const index = buildSiteIndex(site())
    const at = (code: string) => must(index.byKey.get(code))
    expect(sharedFeeder([at("A3"), at("B1")])?.code).toBe("A2")
    expect(sharedFeeder([at("A3"), at("B2")])).toBeNull()
    expect(sharedFeeder([at("A3")])).toBeNull()
  })

  it("doesn't ask what is on a switch that feeds others", () => {
    const [panel] = buildSiteIndex(site()).panels
    expect(unmappedSwitches(must(panel))).toStrictEqual([])
    expect(siteStats(site())).toMatchObject({
      breakers: 2,
      breakersWithThings: 2,
    })
    expect(siteIssues(site())).toStrictEqual([])
  })

  it("ignores a circle saved by an older app and reports it", () => {
    const home = looped()
    expect(feedersOf(find(home, "A3"))).toHaveLength(1)
    expect(siteIssues(home).map((issue) => issue.message)).toStrictEqual([
      "A2 ends up feeding itself",
      "A4 ends up feeding itself",
    ])
  })
})

function marksOf(key: string): string[] {
  return [...feedMarks(must(buildSiteIndex(site()).byKey.get(key))).values()]
}

describe(feedMarks, () => {
  it("says which way the power goes, up and down the chain", () => {
    expect(marksOf("A4")).toStrictEqual(["Feeds A4", "Fed by A4"])
    expect(marksOf("A2")).toStrictEqual(["Fed by A2", "Fed by A2", "Fed by A4"])
    expect(marksOf("B1")).toStrictEqual(["Feeds B1", "Feeds A4"])
  })

  it("marks nothing for a switch without feeds", () => {
    expect(marksOf("B2")).toStrictEqual([])
  })
})

describe(codesInWords, () => {
  it("joins runs of numbers and skips the gaps", () => {
    const list = ["A10", "A3", "A4", "A5", "A11", "B1"].map((code) => ({
      code,
    }))
    expect(codesInWords(list)).toBe("A3 to A5, A10, A11 and B1")
  })
})
