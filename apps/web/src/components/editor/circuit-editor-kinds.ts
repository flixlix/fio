import { RiFridgeLine, RiLightbulbLine, RiPlugLine } from "@remixicon/react"
import type { Module, Panel, PointKind } from "@workspace/core"

export const kindIcon: Record<PointKind, typeof RiLightbulbLine> = {
  light: RiLightbulbLine,
  socket: RiPlugLine,
  appliance: RiFridgeLine,
}

export function circuitsOf(panel: Panel) {
  return panel.modules.filter((m) => m.type === "breaker" || m.type === "other")
}

export function circuitName(module: Module) {
  return module.label === "" ? module.code : `${module.code} · ${module.label}`
}
