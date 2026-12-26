import { powerPath } from "./feeds"
import type { PanelIndex, PanelSwitch, SiteIndex } from "./site-types"

export type SwitchGroup = {
  feeder: PanelSwitch | null
  switches: PanelSwitch[]
}

export function panelGroups(
  index: SiteIndex,
  { switches }: PanelIndex
): SwitchGroup[] {
  const groups = new Map<PanelSwitch | null, PanelSwitch[]>()
  for (const sw of switches) {
    const feeder = powerPath(index, sw)[0] ?? null
    groups.set(feeder, [...(groups.get(feeder) ?? []), sw])
  }
  const place = ({ feeder }: SwitchGroup) =>
    feeder ? index.switches.indexOf(feeder) : -1
  return [...groups]
    .map(([feeder, fed]) => ({ feeder, switches: fed }))
    .toSorted((a, b) => place(a) - place(b))
}
