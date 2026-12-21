import type { Tab } from "@/components/editor/edit-page-tabs"
import { SITE_TABS } from "@/components/site-tabs"
import type { SiteTab } from "@/components/site-tabs"

export type Side = "panel" | "network"

type SideNav = {
  name: string
  home: SiteTab["to"]
  views: SiteTab[]
  edits: Tab[]
}

const networkViews = new Set<SiteTab["to"]>(["/s/$siteId/ports"])

export const sides: Record<Side, SideNav> = {
  panel: {
    name: "Electrical panel",
    home: "/s/$siteId",
    views: SITE_TABS.filter((tab) => !networkViews.has(tab.to)),
    edits: ["describe", "panel", "breakers", "rcd", "rooms", "data"],
  },
  network: {
    name: "Network cabinet",
    home: "/s/$siteId/ports",
    views: SITE_TABS.filter((tab) => networkViews.has(tab.to)),
    edits: ["network"],
  },
}

export const sideOrder: Side[] = ["panel", "network"]

export function toSide(value: string): Side {
  return value === "network" ? "network" : "panel"
}

const networkPath = /^\/s\/[^/]+\/(?:ports|p\/)/u

export function sideOf(pathname: string, editTab: Tab | null): Side {
  if (editTab !== null) return editTab === "network" ? "network" : "panel"
  return networkPath.test(pathname) ? "network" : "panel"
}
