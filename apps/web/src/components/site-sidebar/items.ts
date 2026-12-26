import {
  RiFlashlightLine,
  RiLayoutRowLine,
  RiListCheck2,
  RiPrinterLine,
  RiShieldFlashLine,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import type { Tab } from "@/components/editor/edit-page-tabs"

export const editIcons: Record<Tab, RemixiconComponentType> = {
  missing: RiListCheck2,
  panel: RiLayoutRowLine,
  rcd: RiShieldFlashLine,
  breakers: RiFlashlightLine,
  data: RiPrinterLine,
}
