import { readExampleHome } from "@workspace/core"
import type { Site, SiteSummary } from "@workspace/core"

import { ensureRepositoryMode, getRepository } from "@/lib/repository"

export async function readSite(id: string): Promise<Site | null> {
  await ensureRepositoryMode()
  const site = await getRepository().get(id)
  return site
}

export async function readExample(): Promise<{ site: Site; saved: boolean }> {
  await ensureRepositoryMode()
  const example = await readExampleHome(getRepository())
  return example
}

export async function listSites(): Promise<SiteSummary[]> {
  await ensureRepositoryMode()
  const sites = await getRepository().list()
  return sites
}
