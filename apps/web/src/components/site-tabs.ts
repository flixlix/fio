import {
  RiLayoutGridLine,
  RiRouterLine,
  RiSearchLine,
  RiSparkling2Line,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

export type SiteTab = {
  to: "/s/$siteId" | "/s/$siteId/panel" | "/s/$siteId/ports" | "/s/$siteId/ask"
  label: string
  icon: RemixiconComponentType
  activeOptions: { exact: boolean; includeSearch: false }
}

const EXACT = { exact: true, includeSearch: false } as const
const PREFIX = { exact: false, includeSearch: false } as const

const findTab: SiteTab = {
  to: "/s/$siteId",
  label: "Find",
  icon: RiSearchLine,
  activeOptions: EXACT,
}

const panelTab: SiteTab = {
  to: "/s/$siteId/panel",
  label: "Panel",
  icon: RiLayoutGridLine,
  activeOptions: PREFIX,
}

export const PHONE_TABS = [findTab, panelTab]

export const SITE_TABS: SiteTab[] = [
  findTab,
  panelTab,
  {
    to: "/s/$siteId/ports",
    label: "Network",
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
