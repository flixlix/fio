import { sameContent } from "@workspace/core"
import type { Site } from "@workspace/core"
import { commitVersion } from "./commit"
import { savedSites } from "./history-read"
import { loadSite } from "./site-read"
import { SiteWriteConflictError, stamp } from "./site-write"
import type { Actor, WriteContext } from "./site-write"

export class VersionNotFoundError extends Error {
  public constructor(siteId: string, version: number) {
    super(`Site ${siteId} has no saved version ${String(version)}`)
    this.name = "VersionNotFoundError"
  }
}

type Restore = { siteId: string; version: number; actor: Actor }
type Planned = Restore & { target: Site }

async function attemptRestore(
  context: WriteContext,
  { siteId, version, actor, target }: Planned
): Promise<Site | null> {
  const current = await loadSite(context.db, siteId)
  if (sameContent(current, target)) return current
  const saved = stamp(context, target, current.version + 1)
  const committed = await commitVersion(context.db, {
    siteId,
    baseVersion: current.version,
    doc: saved,
    ops: [],
    actorId: actor.userId,
    source: actor.source,
    clientMutationId: context.newMutationId(),
    restoredFrom: version,
  })
  return committed ? saved : null
}

async function restoreFrom(
  context: WriteContext,
  restore: Planned,
  attempt = 1
): Promise<Site> {
  const site = await attemptRestore(context, restore)
  if (site) return site
  if (attempt >= context.maxAttempts) {
    throw new SiteWriteConflictError(restore.siteId)
  }
  return restoreFrom(context, restore, attempt + 1)
}

export async function restoreSite(
  context: WriteContext,
  restore: Restore
): Promise<Site> {
  const { siteId, version } = restore
  const saved = await savedSites(context.db, siteId, [version])
  const target = saved.get(version)
  if (!target) throw new VersionNotFoundError(siteId, version)
  const site = await restoreFrom(context, { ...restore, target: target.site })
  return site
}
