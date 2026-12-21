import { listSitesWithDemo, readSiteWithDemo } from "@workspace/core"
import type { Site, SiteSummary } from "@workspace/core"

import { ensureRepositoryMode, getRepository } from "@/lib/repository"

export async function readSite(id: string): Promise<Site | null> {
  await ensureRepositoryMode()
  const site = await readSiteWithDemo(getRepository(), id)
  return site
}

export async function listSites(): Promise<SiteSummary[]> {
  await ensureRepositoryMode()
  const sites = await listSitesWithDemo(getRepository())
  return sites
}
