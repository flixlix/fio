import { newSite } from "@workspace/core"
import { eq } from "drizzle-orm"
import { describe, expect, it } from "vite-plus/test"
import { planAccountDeletion, releaseAccountData } from "./account-store"
import { users } from "./auth-schema"
import type { Database } from "./client"
import { siteInvites, siteMembers } from "./site-schema"
import type { MemberRole } from "./site-schema"
import { createSiteStore } from "./site-store"
import { createTestDatabase } from "./testing"

const pgliteTestTimeout = 30_000
const leaver = { id: "u1", email: "Leaver@Example.com" }

async function setup() {
  const db = await createTestDatabase()
  await db.insert(users).values([
    { id: "u1", name: "Leaver", email: "leaver@example.com" },
    { id: "u2", name: "Early", email: "early@example.com" },
    { id: "u3", name: "Late", email: "late@example.com" },
  ])
  return { db, store: createSiteStore(db) }
}

type Membership = {
  siteId: string
  userId: string
  role: MemberRole
  createdAt: string
}

async function join(db: Database, member: Membership) {
  await db
    .insert(siteMembers)
    .values({ ...member, createdAt: new Date(member.createdAt) })
}

async function sharedSites() {
  const { db, store } = await setup()
  const alone = await store.create(newSite("Alone"), "u1")
  const coOwned = await store.create(newSite("Shared"), "u1")
  const flat = await store.create(newSite("Flat"), "u1")
  const theirs = await store.create(newSite("Theirs"), "u2")
  await join(db, {
    siteId: coOwned.id,
    userId: "u3",
    role: "owner",
    createdAt: "2026-12-02",
  })
  await join(db, {
    siteId: flat.id,
    userId: "u3",
    role: "editor",
    createdAt: "2026-12-03",
  })
  await join(db, {
    siteId: flat.id,
    userId: "u2",
    role: "editor",
    createdAt: "2026-12-01",
  })
  await join(db, {
    siteId: theirs.id,
    userId: "u1",
    role: "editor",
    createdAt: "2026-12-01",
  })
  return { db, store, alone, coOwned, flat, theirs }
}

async function deleteLeaver(db: Database) {
  await releaseAccountData(db, leaver)
  await db.delete(users).where(eq(users.id, "u1"))
}

describe("account deletion", { timeout: pgliteTestTimeout }, () => {
  it("plans to delete sites nobody else is on and hand the rest over", async () => {
    const { db, alone, flat } = await sharedSites()
    await expect(planAccountDeletion(db, "u1")).resolves.toStrictEqual({
      deleteSites: [{ siteId: alone.id, siteName: "Alone" }],
      handOver: [
        { siteId: flat.id, siteName: "Flat", toUserId: "u2", toName: "Early" },
      ],
    })
  })

  it("removes the lone site and promotes the longest-standing editor", async () => {
    const { db, store, alone, flat } = await sharedSites()
    await deleteLeaver(db)
    await expect(store.get(alone.id)).resolves.toBeNull()
    await expect(store.roleOf(flat.id, "u2")).resolves.toBe("owner")
    await expect(store.roleOf(flat.id, "u3")).resolves.toBe("editor")
  })

  it("leaves co-owned sites and others' sites to them", async () => {
    const { db, store, coOwned, theirs } = await sharedSites()
    await deleteLeaver(db)
    await expect(store.roleOf(coOwned.id, "u3")).resolves.toBe("owner")
    await expect(store.roleOf(theirs.id, "u2")).resolves.toBe("owner")
    await expect(store.roleOf(theirs.id, "u1")).resolves.toBeNull()
  })

  it("drops invites sent to the account's email", async () => {
    const { db, store } = await setup()
    const site = await store.create(newSite("Home"), "u2")
    await db.insert(siteInvites).values({
      id: "inv1",
      siteId: site.id,
      email: "leaver@example.com",
      role: "editor",
      tokenHash: "hash-inv1",
      expiresAt: new Date("2027-01-01"),
      createdBy: "u2",
    })
    await releaseAccountData(db, leaver)
    await expect(db.select().from(siteInvites)).resolves.toStrictEqual([])
  })
})
