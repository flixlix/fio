import { mapsThings } from "./feeds"
import type { Site } from "./schema"
import { buildSiteIndex } from "./site-index"
import type { PanelIndex, PanelSwitch } from "./site-types"

export const SPARE_LABEL = "Spare"
export const TRIED_LABEL = "Nothing found"

export function saysEmpty(label: string): boolean {
  return label === SPARE_LABEL || label === TRIED_LABEL
}

export function unmappedSwitches(panel: PanelIndex): PanelSwitch[] {
  return panel.switches.filter(
    (sw) => mapsThings(sw) && sw.things.length === 0 && sw.label === ""
  )
}

export function nextUnmapped(
  panel: PanelIndex,
  from: PanelSwitch
): PanelSwitch | null {
  const at = (sw: PanelSwitch) => panel.switches.indexOf(sw)
  const left = unmappedSwitches(panel).filter((sw) => sw.id !== from.id)
  const start = panel.switches.findIndex((sw) => sw.id === from.id)
  return left.find((sw) => at(sw) > start) ?? left[0] ?? null
}

export function firstUnmapped(site: Site): PanelSwitch | null {
  for (const panel of buildSiteIndex(site).panels) {
    const [first] = unmappedSwitches(panel)
    if (first) return first
  }
  return null
}
