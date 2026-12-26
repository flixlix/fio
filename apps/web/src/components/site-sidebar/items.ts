import {
  RiChat3Line,
  RiHome4Line,
  RiPlugLine,
  RiPrinterLine,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import type { Tab } from "@/components/editor/edit-page-tabs"

export const editIcons: Record<Tab, RemixiconComponentType> = {
  describe: RiChat3Line,
  rooms: RiHome4Line,
  network: RiPlugLine,
  data: RiPrinterLine,
}
