import { SiteNotFoundError, parseSite, upgradeOps } from "@workspace/core"
import type { Site, SiteSummary } from "@workspace/core"
import { and, desc, eq } from "drizzle-orm"
import type { Database } from "./client"
import { siteMembers, siteOps, sites } from "./site-schema"
import type { MemberRole } from "./site-schema"

export type MemberSiteSummary = SiteSummary & { role: MemberRole }

export async function findSite(db: Database, siteId: string) {
  const rows = await db
    .select({ doc: sites.doc })
    .from(sites)
    .where(eq(sites.id, siteId))
  const [row] = rows
  return row ? parseSite(row.doc) : null
}

export async function loadSite(db: Database, siteId: string): Promise<Site> {
  const site = await findSite(db, siteId)
  if (!site) throw new SiteNotFoundError(siteId)
  return site
}

export async function wasApplied(
  db: Database,
  siteId: string,
  clientMutationId: string
): Promise<boolean> {
  const rows = await db
    .select({ version: siteOps.version })
    .from(siteOps)
    .where(
      and(
        eq(siteOps.siteId, siteId),
        eq(siteOps.clientMutationId, clientMutationId)
      )
    )
  return rows.length > 0
}

export async function listSitesForUser(
  db: Database,
  userId: string
): Promise<MemberSiteSummary[]> {
  const rows = await db
    .select({ doc: sites.doc, role: siteMembers.role })
    .from(siteMembers)
    .innerJoin(sites, eq(sites.id, siteMembers.siteId))
    .where(eq(siteMembers.userId, userId))
    .orderBy(desc(sites.updatedAt))
  return rows.map((row) => {
    const site = parseSite(row.doc)
    return {
      id: site.id,
      name: site.name,
      version: site.version,
      updatedAt: site.updatedAt,
      role: row.role,
    }
  })
}

export async function memberRole(
  db: Database,
  siteId: string,
  userId: string
): Promise<MemberRole | null> {
  const rows = await db
    .select({ role: siteMembers.role })
    .from(siteMembers)
    .where(and(eq(siteMembers.siteId, siteId), eq(siteMembers.userId, userId)))
  return rows[0]?.role ?? null
}

export async function siteHistory(db: Database, siteId: string, limit: number) {
  const rows = await db
    .select({
      version: siteOps.version,
      ops: siteOps.ops,
      actorId: siteOps.actorId,
      source: siteOps.source,
      createdAt: siteOps.createdAt,
    })
    .from(siteOps)
    .where(eq(siteOps.siteId, siteId))
    .orderBy(desc(siteOps.version))
    .limit(limit)
  for (const row of rows) row.ops = upgradeOps(row.ops)
  return rows
}
