import type { Site } from "./schema"
import { SiteNotFoundError } from "./repository"
import type { SiteRepository, SiteSummary } from "./repository"

export class SiteNameError extends Error {
  public constructor() {
    super("A site needs a name.")
    this.name = "SiteNameError"
  }
}

export function canDeleteSite(summary: Pick<SiteSummary, "role">): boolean {
  return summary.role !== "editor"
}

export async function renameSite(
  repository: SiteRepository,
  siteId: string,
  name: string
): Promise<Site> {
  const trimmed = name.trim()
  if (trimmed === "") throw new SiteNameError()
  const site = await repository.get(siteId)
  if (!site) throw new SiteNotFoundError(siteId)
  if (site.name === trimmed) return site
  const result = await repository.applyOps(siteId, {
    baseVersion: site.version,
    ops: [{ type: "site.rename", name: trimmed }],
    clientMutationId: crypto.randomUUID(),
  })
  if ("conflict" in result) throw new Error(result.conflict.error)
  return result.site
}
