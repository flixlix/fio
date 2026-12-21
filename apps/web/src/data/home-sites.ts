import { DEMO_SITE_ID, siteStats } from "@workspace/core"
import type { SiteRole, SiteStats, SiteSummary } from "@workspace/core"

import { readSite } from "@/data/reader"

export type HomeSite = {
  id: string
  name: string
  demo: boolean
  role?: SiteRole | undefined
  updatedAt: string
  stats: SiteStats | null
}

const DEMO_SUFFIX = /\s*\(demo\)$/u

export async function loadHomeSites(list: SiteSummary[]): Promise<HomeSite[]> {
  const sites = await Promise.all(
    list.map(async (summary) => {
      const site = await readSite(summary.id)
      const demo = summary.id === DEMO_SITE_ID
      return {
        id: summary.id,
        name: demo ? summary.name.replace(DEMO_SUFFIX, "") : summary.name,
        demo,
        role: summary.role,
        updatedAt: summary.updatedAt,
        stats: site ? siteStats(site) : null,
      }
    })
  )
  return sites
}

const SECOND = 1000
const MINUTE = 60
const HOUR = 3600
const DAY = 86_400
const WEEK = 604_800
const MONTH = 2_592_000
const YEAR = 31_536_000
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", YEAR],
  ["month", MONTH],
  ["week", WEEK],
  ["day", DAY],
  ["hour", HOUR],
  ["minute", MINUTE],
]

export function editedAgo(iso: string, now = Date.now()): string {
  if (iso === "") return "Example"
  const seconds = (Date.parse(iso) - now) / SECOND
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
  const unit = UNITS.find(([, size]) => Math.abs(seconds) >= size)
  if (!unit) return "Just now"
  return format.format(Math.round(seconds / unit[1]), unit[0])
}

export function mappedLine(stats: SiteStats | null): string {
  if (!stats) return ""
  if (stats.breakers === 0) return "No switches yet"
  return `${stats.breakersWithThings} of ${stats.breakers} mapped`
}
