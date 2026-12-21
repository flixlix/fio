import { parseSite } from "@workspace/core"
import { and, asc, eq, inArray, ne, sql } from "drizzle-orm"
import { users } from "./auth-schema"
import type { Database } from "./client"
import { siteInvites, siteMembers, sites } from "./site-schema"
import type { MemberRole } from "./site-schema"

export type SiteHandover = {
  siteId: string
  siteName: string
  toUserId: string
  toName: string
}

export type AccountDeletionPlan = {
  deleteSites: { siteId: string; siteName: string }[]
  handOver: SiteHandover[]
}

type OtherMember = {
  siteId: string
  userId: string
  name: string
  role: MemberRole
}

async function ownedSites(db: Database, userId: string) {
  const rows = await db
    .select({ id: sites.id, doc: sites.doc })
    .from(siteMembers)
    .innerJoin(sites, eq(sites.id, siteMembers.siteId))
    .where(and(eq(siteMembers.userId, userId), eq(siteMembers.role, "owner")))
    .orderBy(asc(sites.id))
  return rows.map((row) => ({
    siteId: row.id,
    siteName: parseSite(row.doc).name,
  }))
}

async function otherMembers(
  db: Database,
  userId: string,
  siteIds: string[]
): Promise<OtherMember[]> {
  if (siteIds.length === 0) return []
  const rows = await db
    .select({
      siteId: siteMembers.siteId,
      userId: siteMembers.userId,
      name: users.name,
      role: siteMembers.role,
    })
    .from(siteMembers)
    .innerJoin(users, eq(users.id, siteMembers.userId))
    .where(
      and(inArray(siteMembers.siteId, siteIds), ne(siteMembers.userId, userId))
    )
    .orderBy(asc(siteMembers.createdAt), asc(siteMembers.userId))
  return rows
}

export async function planAccountDeletion(
  db: Database,
  userId: string
): Promise<AccountDeletionPlan> {
  const owned = await ownedSites(db, userId)
  const others = await otherMembers(
    db,
    userId,
    owned.map((site) => site.siteId)
  )
  const plan: AccountDeletionPlan = { deleteSites: [], handOver: [] }
  for (const site of owned) {
    const members = others.filter((member) => member.siteId === site.siteId)
    if (members.some((member) => member.role === "owner")) continue
    const [heir] = members
    if (heir) {
      plan.handOver.push({ ...site, toUserId: heir.userId, toName: heir.name })
    } else plan.deleteSites.push(site)
  }
  return plan
}

export async function releaseAccountData(
  db: Database,
  user: { id: string; email: string }
): Promise<AccountDeletionPlan> {
  const plan = await planAccountDeletion(db, user.id)
  await db.transaction(async (tx) => {
    await Promise.all(
      plan.handOver.map(async (handover) => {
        await tx
          .update(siteMembers)
          .set({ role: "owner" })
          .where(
            and(
              eq(siteMembers.siteId, handover.siteId),
              eq(siteMembers.userId, handover.toUserId)
            )
          )
      })
    )
    const doomed = plan.deleteSites.map((site) => site.siteId)
    if (doomed.length > 0) {
      await tx.delete(sites).where(inArray(sites.id, doomed))
    }
    await tx
      .delete(siteInvites)
      .where(sql`lower(${siteInvites.email}) = lower(${user.email})`)
  })
  return plan
}
