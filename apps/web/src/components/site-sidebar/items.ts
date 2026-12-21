import {
  RiChat3Line,
  RiDatabase2Line,
  RiFlashlightLine,
  RiHome4Line,
  RiLayoutGridLine,
  RiRouterLine,
  RiShieldFlashLine,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import type { Tab } from "@/components/editor/edit-page-tabs"

export const editOrder: Tab[] = [
  "describe",
  "panel",
  "circuits",
  "rcd",
  "rooms",
  "network",
  "data",
]

export const editIcons: Record<Tab, RemixiconComponentType> = {
  describe: RiChat3Line,
  rooms: RiHome4Line,
  panel: RiLayoutGridLine,
  rcd: RiShieldFlashLine,
  circuits: RiFlashlightLine,
  network: RiRouterLine,
  data: RiDatabase2Line,
}
