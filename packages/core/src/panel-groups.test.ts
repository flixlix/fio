import { describe, expect, it } from "vite-plus/test"

import { panelGroups } from "./panel-groups"
import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"
import { must } from "./testing"

function seedGroups() {
  const index = buildSiteIndex(createSeedSite())
  const panel = must(index.panels[0])
  return { panel, groups: panelGroups(index, panel) }
}

describe("a panel grouped by what feeds it", () => {
  it("lists every switch once", () => {
    const { panel, groups } = seedGroups()
    const listed = groups.flatMap((group) => group.switches)
    expect(listed).toHaveLength(panel.switches.length)
    expect(new Set(listed).size).toBe(panel.switches.length)
  })

  it("starts with the switches nothing feeds, then follows the panel", () => {
    const { panel, groups } = seedGroups()
    expect(groups[0]?.feeder).toBeNull()
    const places = groups
      .slice(1)
      .map(({ feeder }) => panel.switches.indexOf(must(feeder)))
    expect(places).toStrictEqual(places.toSorted((a, b) => a - b))
  })

  it("puts what an RCD feeds under that RCD", () => {
    const { groups } = seedGroups()
    const codes = groups
      .find(({ feeder }) => feeder?.code === "FI1")
      ?.switches.map((sw) => sw.code)
    expect(codes).toContain("F1")
  })
})
