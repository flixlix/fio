import {
  RiFridgeLine,
  RiLightbulbLine,
  RiPlugLine,
  RiRouterLine,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import type { IndexEntryKind } from "@/data/site-index"

export const KIND_ICONS: Record<IndexEntryKind, RemixiconComponentType> = {
  light: RiLightbulbLine,
  socket: RiPlugLine,
  appliance: RiFridgeLine,
  data: RiRouterLine,
}

export const KIND_LABELS: Record<IndexEntryKind, string> = {
  light: "Light",
  socket: "Socket",
  appliance: "Appliance",
  data: "Network jack",
}
