import type { SiteRepository } from "./repository"
import type { Site } from "./schema"
import { createSeedSite } from "./seed"

export const EXAMPLE_HOME_ID = "demo"

export async function readExampleHome(
  repository: SiteRepository
): Promise<{ site: Site; saved: boolean }> {
  const sites = await repository.list()
  const mine = sites.some((s) => s.id === EXAMPLE_HOME_ID)
    ? await repository.get(EXAMPLE_HOME_ID)
    : null
  return mine
    ? { site: mine, saved: true }
    : { site: { ...createSeedSite(), id: EXAMPLE_HOME_ID }, saved: false }
}
