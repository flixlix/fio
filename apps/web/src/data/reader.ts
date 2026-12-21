import { createSeedSite } from "@workspace/core"
import type { Site, SiteSummary } from "@workspace/core"

import { ensureRepositoryMode, getRepository } from "@/lib/repository"

export const DEMO_SITE_ID = "demo"

export async function readSite(id: string): Promise<Site | null> {
  await ensureRepositoryMode()
  const saved = await getRepository().get(id)
  if (saved) return saved
  return id === DEMO_SITE_ID ? { ...createSeedSite(), id: DEMO_SITE_ID } : null
}

export async function listSites(): Promise<SiteSummary[]> {
  await ensureRepositoryMode()
  const sites = await getRepository().list()
  return sites.some((s) => s.id === DEMO_SITE_ID)
    ? sites
    : [
        ...sites,
        {
          id: DEMO_SITE_ID,
          name: `${createSeedSite().name} (demo)`,
          updatedAt: "",
          version: 0,
        },
      ]
}
