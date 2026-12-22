import { describe, expect, it } from "vite-plus/test"

import { feedsInWords, nextTo, positionSentence } from "./position"
import type { Site } from "./schema"
import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"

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
    const words = [seed, fullRowOnly(seed), twoPanels(seed)].map((site) =>
      wordsFor(site)
    )
    await expect(`${JSON.stringify(words, null, 2)}\n`).toMatchFileSnapshot(
      "../fixtures/wording.json"
    )
  })
})
