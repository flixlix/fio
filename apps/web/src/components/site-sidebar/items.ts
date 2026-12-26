import {
  RiChat3Line,
  RiFlashlightLine,
  RiHome4Line,
  RiLayoutRowLine,
  RiNodeTree,
  RiPlugLine,
  RiPrinterLine,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import type { Tab } from "@/components/editor/edit-page-tabs"

export const editIcons: Record<Tab, RemixiconComponentType> = {
  describe: RiChat3Line,
  rooms: RiHome4Line,
  panel: RiLayoutRowLine,
  feeds: RiNodeTree,
  breakers: RiFlashlightLine,
  network: RiPlugLine,
  data: RiPrinterLine,
}
