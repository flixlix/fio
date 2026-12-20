import { and, eq, isNull } from "drizzle-orm"
import { users } from "./auth-schema"
import type { Database } from "./client"
import { siteInvites, siteMembers } from "./site-schema"
import type { MemberRole } from "./site-schema"

export type SiteMember = {
  userId: string
  name: string
  email: string
  role: MemberRole
}

export type NewInvite = {
  id: string
  siteId: string
  email: string
  role: MemberRole
  tokenHash: string
  expiresAt: Date
  createdBy: string
}

export type PendingInvite = {
  id: string
  siteId: string
  email: string
  role: MemberRole
  expiresAt: Date
}

export async function listMembers(
  db: Database,
  siteId: string
): Promise<SiteMember[]> {
  const rows = await db
    .select({
      userId: siteMembers.userId,
      name: users.name,
      email: users.email,
      role: siteMembers.role,
    })
    .from(siteMembers)
    .innerJoin(users, eq(users.id, siteMembers.userId))
    .where(eq(siteMembers.siteId, siteId))
  return rows
}

export async function removeMember(
  db: Database,
  siteId: string,
  userId: string
): Promise<boolean> {
  const rows = await db
    .delete(siteMembers)
    .where(and(eq(siteMembers.siteId, siteId), eq(siteMembers.userId, userId)))
    .returning({ userId: siteMembers.userId })
  return rows.length > 0
}

export async function insertInvite(
  db: Database,
  invite: NewInvite
): Promise<void> {
  await db.insert(siteInvites).values(invite)
}

export async function findOpenInvite(
  db: Database,
  tokenHash: string
): Promise<PendingInvite | null> {
  const rows = await db
    .select({
      id: siteInvites.id,
      siteId: siteInvites.siteId,
      email: siteInvites.email,
      role: siteInvites.role,
      expiresAt: siteInvites.expiresAt,
    })
    .from(siteInvites)
    .where(
      and(eq(siteInvites.tokenHash, tokenHash), isNull(siteInvites.acceptedAt))
    )
  return rows[0] ?? null
}

export async function acceptInvite(
  db: Database,
  invite: PendingInvite,
  accepted: { userId: string; at: Date }
): Promise<void> {
  const { userId, at: now } = accepted
  await db
    .insert(siteMembers)
    .values({ siteId: invite.siteId, userId, role: invite.role })
    .onConflictDoNothing()
  await db
    .update(siteInvites)
    .set({ acceptedAt: now })
    .where(eq(siteInvites.id, invite.id))
}
