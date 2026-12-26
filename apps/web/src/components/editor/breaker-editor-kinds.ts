import { RiFridgeLine, RiLightbulbLine, RiPlugLine } from "@remixicon/react"
import type { ThingKind } from "@workspace/core"

export const kindIcon: Record<ThingKind, typeof RiLightbulbLine> = {
  light: RiLightbulbLine,
  socket: RiPlugLine,
  appliance: RiFridgeLine,
}
