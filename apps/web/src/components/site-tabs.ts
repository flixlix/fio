import {
  RiHome4Line,
  RiLayoutGridLine,
  RiRouterLine,
  RiSearchLine,
  RiSparkling2Line,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

export type SiteTab = {
  to:
    | "/s/$siteId"
    | "/s/$siteId/panel"
    | "/s/$siteId/rooms"
    | "/s/$siteId/ports"
    | "/s/$siteId/ask"
  label: string
  icon: RemixiconComponentType
  activeOptions: { exact: boolean; includeSearch: false }
}

const EXACT = { exact: true, includeSearch: false } as const
const PREFIX = { exact: false, includeSearch: false } as const

export const SITE_TABS: SiteTab[] = [
  { to: "/s/$siteId", label: "Find", icon: RiSearchLine, activeOptions: EXACT },
  {
    to: "/s/$siteId/panel",
    label: "Panel",
    icon: RiLayoutGridLine,
    activeOptions: PREFIX,
  },
  {
    to: "/s/$siteId/rooms",
    label: "Rooms",
    icon: RiHome4Line,
    activeOptions: PREFIX,
  },
  {
    to: "/s/$siteId/ports",
    label: "Ports",
    icon: RiRouterLine,
    activeOptions: PREFIX,
  },
  {
    to: "/s/$siteId/ask",
    label: "Ask",
    icon: RiSparkling2Line,
    activeOptions: PREFIX,
  },
]
