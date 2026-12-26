import { describe, expect, it } from "vite-plus/test"
import { newSite } from "./actions"
import { groupVersions } from "./activity"
import type { SavedVersion } from "./activity"
import { describeChanges } from "./describe"
import { mutateSite, seeded } from "./diff-mutate"
import type { Panel, Site } from "./schema"
import { createSeedSite } from "./seed"
import { must } from "./testing"

function edited(change: (panel: Panel, site: Site) => void): string[] {
  const site = createSeedSite()
  const after = structuredClone(site)
  change(must(after.panels[0]), after)
  return describeChanges(site, after)
}

function fullSwitches(panel: Panel) {
  return panel.switches.filter((sw) => sw.things.length > 1)
}

function moveThing(panel: Panel) {
  const full = fullSwitches(panel)
  const thing = must(must(full[0]).things.shift())
  must(full.at(-1)).things.push({ ...thing, name: "Tumble dryer" })
}

function removeFullSwitch(panel: Panel) {
  const doomed = must(fullSwitches(panel)[0])
  panel.switches = panel.switches.filter((sw) => sw.id !== doomed.id)
}

function swapNeighbours(panel: Panel) {
  const at = panel.switches.findIndex(
    (sw, i) => panel.switches[i + 1]?.row === sw.row
  )
  const [sw] = panel.switches.splice(at, 1)
  panel.switches.splice(at + 1, 0, must(sw))
}

function editF3(panel: Panel) {
  const sw = must(panel.switches.find(({ code }) => code === "F3"))
  Object.assign(sw, { label: "Garden shed", rating: "C99", rcdId: null })
}

function randomDescriptions(rounds: number): string[][] {
  const random = seeded(7)
  let before = createSeedSite()
  return Array.from({ length: rounds }, (_, round) => {
    const after = mutateSite(before, random, String(round))
    const lines = describeChanges(before, after)
    before = after
    return lines
  })
}

const withoutBreakers = (panel: Panel) => {
  const others = panel.switches.filter((sw) => sw.type !== "breaker")
  panel.switches = others
}

describe("describing changes", () => {
  it("says nothing when nothing changed", () => {
    expect(describeChanges(createSeedSite(), createSeedSite())).toStrictEqual(
      []
    )
  })

  it("names the home and the electrician's number, but not the number", () => {
    expect(
      edited((_, site) => {
        site.name = "Holiday flat"
        site.electricianPhone = "+49 30 1234"
      })
    ).toStrictEqual([
      `Renamed the home from “${createSeedSite().name}” to “Holiday flat”`,
      "Added the electrician’s number",
    ])
  })

  it("says what happened to a switch by its code", () => {
    const lines = edited(editF3)
    expect(lines).toHaveLength(3)
    expect(lines[0]).toMatch(/^Changed the label of F3 from “.+” to “Garden/u)
    expect(lines[1]).toMatch(/^Changed F3 from .+ to C99$/u)
    expect(lines[2]).toMatch(/^F3 is no longer fed by FI\d$/u)
  })

  it("names a feeder in another panel", () => {
    const before = createSeedSite()
    const [panel] = before.panels
    const garage = {
      ...structuredClone(must(panel)),
      id: "panel_garage",
      name: "Garage",
      switches: [
        {
          ...must(must(panel).switches[0]),
          id: "sw_g1",
          code: "G1",
          things: [],
        },
      ],
    }
    before.panels.push(garage)
    const after = structuredClone(before)
    const sw = after.panels[0]?.switches.find(({ code }) => code === "F3")
    must(sw).rcdId = "sw_g1"
    expect(describeChanges(before, after)).toStrictEqual([
      "F3 is now fed by G1",
    ])
  })

  it("follows a thing that moves to another switch and gets a new name", () => {
    const lines = edited(moveThing)
    expect(lines).toHaveLength(2)
    expect(lines[0]).toMatch(/^Renamed “.+” to “Tumble dryer”$/u)
    expect(lines[1]).toMatch(/^Moved “Tumble dryer” from \w+ to \w+$/u)
  })

  it("mentions a removed switch once, with its things", () => {
    const lines = edited(removeFullSwitch)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatch(/^Removed .+ with \d+ things$/u)
  })

  it("counts instead of listing when many switches go", () => {
    expect(edited(withoutBreakers)).toStrictEqual(["Removed 19 switches"])
  })

  it("notices two switches trading places", () => {
    const lines = edited(swapNeighbours)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatch(/^Reordered the switches in row \d$/u)
  })

  it("has words for every random edit", () => {
    const all = randomDescriptions(100)
    expect(all.filter((lines) => lines.length === 0)).toStrictEqual([])
    expect(all.flat().join("\n")).not.toMatch(/undefined|“”|another switch/u)
  })

  it("describes a new home against an empty one", () => {
    const empty = newSite("Home")
    const { floors, panels } = createSeedSite()
    expect(describeChanges(empty, { ...empty, floors, panels })).toContain(
      `Added the panel “${must(panels[0]).name}”`
    )
  })
})

function saved(
  version: number,
  minute: number,
  extra: Partial<SavedVersion> = {}
): SavedVersion {
  const createdAt = new Date(Date.UTC(2026, 0, 1, 12, minute))
  return { version, createdAt, actorId: "u1", restoredFrom: null, ...extra }
}

function spans(versions: SavedVersion[]) {
  return groupVersions(versions).map(({ first, last }) => [
    first.version,
    last.version,
  ])
}

describe("grouping versions", () => {
  it("joins edits one person makes in one sitting", () => {
    expect(
      spans([saved(5, 40), saved(4, 12), saved(3, 6), saved(2, 1)])
    ).toStrictEqual([
      [5, 5],
      [2, 4],
    ])
  })

  it("keeps other people and going back apart", () => {
    expect(
      spans([
        saved(6, 5),
        saved(5, 4, { restoredFrom: 2 }),
        saved(4, 3),
        saved(3, 2, { actorId: "u2" }),
        saved(2, 1),
      ])
    ).toStrictEqual([
      [6, 6],
      [5, 5],
      [4, 4],
      [3, 3],
      [2, 2],
    ])
  })
})
