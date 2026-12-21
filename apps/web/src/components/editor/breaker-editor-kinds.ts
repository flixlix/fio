import { RiFridgeLine, RiLightbulbLine, RiPlugLine } from "@remixicon/react"
import type { Panel, ThingKind } from "@workspace/core"

export const kindIcon: Record<ThingKind, typeof RiLightbulbLine> = {
  light: RiLightbulbLine,
  socket: RiPlugLine,
  appliance: RiFridgeLine,
}

export function circuitsOf(panel: Panel) {
  return panel.switches.filter(
    (m) => m.type === "breaker" || m.type === "other"
  )
}
