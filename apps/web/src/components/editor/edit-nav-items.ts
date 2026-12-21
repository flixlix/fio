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

type NavGroup = { label: string; tabs: Tab[] }

export const navGroups: NavGroup[] = [
  { label: "Site", tabs: ["describe", "rooms"] },
  { label: "Electrical", tabs: ["panel", "rcd", "circuits"] },
  { label: "Network", tabs: ["network"] },
]

export const footerTabs: Tab[] = ["data"]

export const tabIcons: Record<Tab, RemixiconComponentType> = {
  describe: RiChat3Line,
  rooms: RiHome4Line,
  panel: RiLayoutGridLine,
  rcd: RiShieldFlashLine,
  circuits: RiFlashlightLine,
  network: RiRouterLine,
  data: RiDatabase2Line,
}
