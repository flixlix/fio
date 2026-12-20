import { OpError, applyOps, parseSite } from "@workspace/core"
import type { ApplyOpsInput, ApplyOpsResult, Site } from "@workspace/core"
import { eq } from "drizzle-orm"
import type { Database } from "./client"
import { commitVersion } from "./commit"
import { loadSite, wasApplied } from "./site-read"
import { siteMembers, siteOps, sites } from "./site-schema"
import type { OpSource } from "./site-schema"

export type Actor = {
  userId: string | null
  source: OpSource
}

export type WriteContext = {
  db: Database
  now: () => Date
  newMutationId: () => string
  maxAttempts: number
}

export class SiteWriteConflictError extends Error {
  public readonly siteId: string

  public constructor(siteId: string) {
    super(`Site ${siteId} changed too often to save`)
    this.name = "SiteWriteConflictError"
    this.siteId = siteId
  }
}

function stamp(context: WriteContext, site: Site, version: number): Site {
  return parseSite({ ...site, version, updatedAt: context.now().toISOString() })
}

function tryApply(site: Site, input: ApplyOpsInput): Site | string {
  try {
    return applyOps(site, input.ops)
  } catch (error) {
    if (error instanceof OpError) return error.message
    throw error
  }
}

export async function createSite(
  context: WriteContext,
  site: Site,
  ownerId: string
): Promise<Site> {
  const saved = stamp(context, site, 1)
  const { db } = context
  await db.insert(sites).values({ id: saved.id, doc: saved, version: 1 })
  await db
    .insert(siteMembers)
    .values({ siteId: saved.id, userId: ownerId, role: "owner" })
  await db.insert(siteOps).values({
    siteId: saved.id,
    version: 1,
    ops: [],
    actorId: ownerId,
    source: "import",
    clientMutationId: context.newMutationId(),
  })
  return saved
}

export async function replaceSite(
  context: WriteContext,
  site: Site,
  actor: Actor
): Promise<Site> {
  const current = await loadSite(context.db, site.id)
  const saved = stamp(context, site, current.version + 1)
  const committed = await commitVersion(context.db, {
    siteId: site.id,
    baseVersion: current.version,
    doc: saved,
    ops: [],
    actorId: actor.userId,
    source: actor.source,
    clientMutationId: context.newMutationId(),
  })
  if (!committed) throw new SiteWriteConflictError(site.id)
  return saved
}

type OpsWrite = { siteId: string; input: ApplyOpsInput; actor: Actor }

async function tryCommit(
  context: WriteContext,
  next: Site,
  write: OpsWrite
): Promise<boolean> {
  try {
    return await commitVersion(context.db, {
      siteId: write.siteId,
      baseVersion: next.version - 1,
      doc: next,
      ops: write.input.ops,
      actorId: write.actor.userId,
      source: write.actor.source,
      clientMutationId: write.input.clientMutationId,
    })
  } catch (error) {
    const applied = await wasApplied(
      context.db,
      write.siteId,
      write.input.clientMutationId
    )
    if (applied) return false
    throw error
  }
}

async function attemptOps(
  context: WriteContext,
  write: OpsWrite
): Promise<ApplyOpsResult | null> {
  const current = await loadSite(context.db, write.siteId)
  const { clientMutationId } = write.input
  if (await wasApplied(context.db, write.siteId, clientMutationId)) {
    return { site: current, version: current.version }
  }
  const next = tryApply(current, write.input)
  if (typeof next === "string") {
    return {
      conflict: { version: current.version, site: current, error: next },
    }
  }
  const saved = stamp(context, next, current.version + 1)
  const committed = await tryCommit(context, saved, write)
  return committed ? { site: saved, version: saved.version } : null
}

export async function applySiteOps(
  context: WriteContext,
  write: OpsWrite,
  attempt = 1
): Promise<ApplyOpsResult> {
  const result = await attemptOps(context, write)
  if (result) return result
  if (attempt >= context.maxAttempts) {
    throw new SiteWriteConflictError(write.siteId)
  }
  return applySiteOps(context, write, attempt + 1)
}

export async function removeSite(db: Database, siteId: string) {
  await db.delete(sites).where(eq(sites.id, siteId))
}
