import type { SiteRepository, SiteSummary } from "./repository"
import type { Site } from "./schema"
import { createSeedSite } from "./seed"

export const DEMO_SITE_ID = "demo"

function savedDemo(sites: SiteSummary[]): boolean {
  return sites.some((s) => s.id === DEMO_SITE_ID)
}

export async function listSitesWithDemo(
  repository: SiteRepository
): Promise<SiteSummary[]> {
  const sites = await repository.list()
  if (savedDemo(sites)) return sites
  const demo = {
    id: DEMO_SITE_ID,
    name: `${createSeedSite().name} (demo)`,
    updatedAt: "",
    version: 0,
  }
  return [...sites, demo]
}

export async function readSiteWithDemo(
  repository: SiteRepository,
  id: string
): Promise<Site | null> {
  if (id !== DEMO_SITE_ID) return repository.get(id)
  const sites = await repository.list()
  if (savedDemo(sites)) return repository.get(id)
  return { ...createSeedSite(), id: DEMO_SITE_ID }
}
