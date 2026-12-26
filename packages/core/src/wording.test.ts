import { describe, expect, it } from "vite-plus/test"

import { slotsUsed } from "./derive"
import { feedsInWords, nextTo, positionSentence } from "./position"
import type { Site } from "./schema"
import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"
import { must } from "./testing"

function fullRowOnly(site: Site): Site {
  return {
    ...site,
    id: "site_one_row",
    panels: site.panels.map((panel) => {
      const switches = panel.switches.filter((sw) => sw.row === 1)
      const slotsPerRow = switches.reduce((sum, sw) => sum + sw.slots, 0)
      return { ...panel, rowCount: 1, slotsPerRow, switches }
    }),
  }
}

function withGaps(site: Site): Site {
  const gaps = new Map([
    [0, 2],
    [2, 1],
  ])
  return {
    ...site,
    id: "site_gaps",
    panels: site.panels.map((panel) => {
      const switches = structuredClone(panel.switches).filter(
        (sw) => sw.row === 1
      )
      for (const [i, gap] of gaps) Object.assign(must(switches[i]), { gap })
      return {
        ...panel,
        rowCount: 1,
        slotsPerRow: slotsUsed(switches),
        switches,
      }
    }),
  }
}

function twoPanels(site: Site): Site {
  const garage = site.panels.map((panel) => ({
    ...panel,
    id: "panel_garage",
    name: "Garage",
    rowCount: 5,
    switches: panel.switches.map((sw) => ({
      ...sw,
      id: `${sw.id}_garage`,
      label: "",
      rcdId: sw.rcdId === null ? null : `${sw.rcdId}_garage`,
      things: sw.things.map((t) => ({ ...t, id: `${t.id}_garage` })),
    })),
  }))
  return { ...site, id: "site_two", panels: [...site.panels, ...garage] }
}

function wordsFor(site: Site) {
  const index = buildSiteIndex(site)
  return {
    site,
    switches: index.panels.flatMap((panel) => {
      const [first] = panel.switches
      return panel.switches.map((sw) => ({
        id: sw.id,
        position: positionSentence(panel, sw, index.panels.length),
        feeds: feedsInWords(sw),
        fromFirst: first && first.id !== sw.id ? nextTo(panel, first, sw) : "",
      }))
    }),
  }
}

describe("wording fixture for other platforms", () => {
  it("matches the committed words", async () => {
    const seed = createSeedSite()
    const words = [
      seed,
      fullRowOnly(seed),
      twoPanels(seed),
      withGaps(seed),
    ].map((site) => wordsFor(site))
    await expect(`${JSON.stringify(words, null, 2)}\n`).toMatchFileSnapshot(
      "../fixtures/wording.json"
    )
  })
})
