import { RiLayoutGridLine, RiSearchLine } from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

export type SiteTab = {
  to: "/s/$siteId" | "/s/$siteId/panel"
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

export const SITE_TABS = [findTab, panelTab]
