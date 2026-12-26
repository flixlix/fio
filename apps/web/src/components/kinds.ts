import { RiFridgeLine, RiLightbulbLine, RiPlugLine } from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import type { ThingKind } from "@workspace/core"

export const KIND_ICONS: Record<ThingKind, RemixiconComponentType> = {
  light: RiLightbulbLine,
  socket: RiPlugLine,
  appliance: RiFridgeLine,
}

export const KIND_LABELS: Record<ThingKind, string> = {
  light: "Light",
  socket: "Socket",
  appliance: "Appliance",
}
