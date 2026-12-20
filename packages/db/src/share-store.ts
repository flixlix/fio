import { and, desc, eq } from "drizzle-orm"
import type { Database } from "./client"
import { shareLinks } from "./site-schema"
import type { ShareVisibility } from "./site-schema"

export type ShareLink = {
  id: string
  siteId: string
  name: string
  visibility: ShareVisibility
  expiresAt: Date | null
  revokedAt: Date | null
  createdAt: Date
}

export type NewShareLink = {
  id: string
  siteId: string
  name: string
  tokenHash: string
  visibility: ShareVisibility
  expiresAt: Date | null
  createdBy: string | null
}

const publicColumns = {
  id: shareLinks.id,
  siteId: shareLinks.siteId,
  name: shareLinks.name,
  visibility: shareLinks.visibility,
  expiresAt: shareLinks.expiresAt,
  revokedAt: shareLinks.revokedAt,
  createdAt: shareLinks.createdAt,
}

export async function insertShareLink(
  db: Database,
  link: NewShareLink
): Promise<ShareLink> {
  const rows = await db.insert(shareLinks).values(link).returning(publicColumns)
  const [created] = rows
  if (!created) throw new Error("Share link was not created")
  return created
}

export async function listShareLinks(
  db: Database,
  siteId: string
): Promise<ShareLink[]> {
  const rows = await db
    .select(publicColumns)
    .from(shareLinks)
    .where(eq(shareLinks.siteId, siteId))
    .orderBy(desc(shareLinks.createdAt))
  return rows
}

export async function revokeShareLink(
  db: Database,
  link: { siteId: string; linkId: string },
  now: Date
): Promise<boolean> {
  const { siteId, linkId } = link
  const rows = await db
    .update(shareLinks)
    .set({ revokedAt: now })
    .where(and(eq(shareLinks.siteId, siteId), eq(shareLinks.id, linkId)))
    .returning({ id: shareLinks.id })
  return rows.length > 0
}

export async function findShareLinkByHash(
  db: Database,
  tokenHash: string
): Promise<ShareLink | null> {
  const rows = await db
    .select(publicColumns)
    .from(shareLinks)
    .where(eq(shareLinks.tokenHash, tokenHash))
  return rows[0] ?? null
}
