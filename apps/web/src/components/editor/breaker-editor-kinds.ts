import { RiFridgeLine, RiLightbulbLine, RiPlugLine } from "@remixicon/react"
import type { Panel, Switch, ThingKind } from "@workspace/core"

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

export function breakerName(sw: Switch) {
  return sw.label === "" ? sw.code : `${sw.code} · ${sw.label}`
}
