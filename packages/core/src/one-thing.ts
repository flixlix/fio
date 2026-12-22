import { newPanel, newSite, newSwitch } from "./actions"
import { panelLetter } from "./panel-fill"
import { limits } from "./schema"
import type { Panel, Site, Thing } from "./schema"

export type OneThingPlace = { rowCount: number; row: number; nth: number }

const usualSlots = 12

function panelUpTo({ rowCount, row, nth }: OneThingPlace): Panel {
  const letter = panelLetter(0)
  return {
    ...newPanel("Main panel"),
    rowCount,
    slotsPerRow: Math.min(limits.maxSlotsPerRow, Math.max(usualSlots, nth + 1)),
    switches: Array.from({ length: nth }, (_, i) =>
      newSwitch(`${letter}${i + 1}`, row, { type: "breaker" })
    ),
  }
}

export function siteWithOneThing(place: OneThingPlace, thing: Thing): Site {
  const site = newSite("", { panel: false, cabinet: false })
  const panel = panelUpTo(place)
  panel.switches.at(-1)?.things.push(thing)
  return { ...site, panels: [panel] }
}
