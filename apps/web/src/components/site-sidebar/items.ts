import {
  RiFlashlightLine,
  RiHome4Line,
  RiLayoutRowLine,
  RiListCheck2,
  RiPlugLine,
  RiPrinterLine,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import type { Tab } from "@/components/editor/edit-page-tabs"

export const editIcons: Record<Tab, RemixiconComponentType> = {
  missing: RiListCheck2,
  rooms: RiHome4Line,
  panel: RiLayoutRowLine,
  breakers: RiFlashlightLine,
  network: RiPlugLine,
  data: RiPrinterLine,
}
