import { newSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { users } from "./auth-schema"
import type { Database } from "./client"
import {
  acceptInvite,
  findOpenInvite,
  insertInvite,
  listMembers,
  removeMember,
} from "./member-store"
import { createSiteStore } from "./site-store"
import { createTestDatabase } from "./testing"

const pgliteTestTimeout = 30_000
const expiresAt = new Date("2027-01-01T00:00:00.000Z")
const acceptedAt = new Date("2026-12-21T10:00:00.000Z")

async function setup() {
  const db = await createTestDatabase()
  await db.insert(users).values([
    { id: "u1", name: "Owner", email: "owner@example.com" },
    { id: "u2", name: "Guest", email: "guest@example.com" },
  ])
  const store = createSiteStore(db)
  const home = await store.create(newSite("Home"), "u1")
  const flat = await store.create(newSite("Flat"), "u1")
  return { db, store, home, flat }
}

async function openInvite(db: Database, tokenHash: string) {
  const open = await findOpenInvite(db, tokenHash)
  if (open === null) throw new Error(`No open invite for ${tokenHash}`)
  return open
}

async function accept(db: Database, tokenHash: string, userId: string) {
  await acceptInvite(db, await openInvite(db, tokenHash), {
    userId,
    at: acceptedAt,
  })
}

function invite(siteId: string, id = "inv1") {
  return {
    id,
    siteId,
    email: "guest@example.com",
    role: "editor" as const,
    tokenHash: `hash-${id}`,
    expiresAt,
    createdBy: "u1",
  }
}

describe("member store", { timeout: pgliteTestTimeout }, () => {
  it("lists the members of one site with their names", async () => {
    const { db, home } = await setup()
    await expect(listMembers(db, home.id)).resolves.toStrictEqual([
      {
        userId: "u1",
        name: "Owner",
        email: "owner@example.com",
        role: "owner",
      },
    ])
  })

  it("accepting an invite grants its role on its site only", async () => {
    const { db, store, home, flat } = await setup()
    await insertInvite(db, invite(home.id))
    await expect(findOpenInvite(db, "hash-inv1")).resolves.toStrictEqual({
      id: "inv1",
      siteId: home.id,
      email: "guest@example.com",
      role: "editor",
      expiresAt,
    })
    await accept(db, "hash-inv1", "u2")
    await expect(store.roleOf(home.id, "u2")).resolves.toBe("editor")
    await expect(store.roleOf(flat.id, "u2")).resolves.toBeNull()
  })

  it("does not find an invite once accepted, or with a wrong hash", async () => {
    const { db, home } = await setup()
    await insertInvite(db, invite(home.id))
    await expect(findOpenInvite(db, "hash-other")).resolves.toBeNull()
    await accept(db, "hash-inv1", "u2")
    await expect(findOpenInvite(db, "hash-inv1")).resolves.toBeNull()
  })

  it("keeps an existing member's role when an invite is accepted again", async () => {
    const { db, store, home } = await setup()
    await insertInvite(db, { ...invite(home.id), role: "editor" })
    await accept(db, "hash-inv1", "u1")
    await expect(store.roleOf(home.id, "u1")).resolves.toBe("owner")
  })

  it("removes a member from one site and reports whether it did", async () => {
    const { db, store, home, flat } = await setup()
    await insertInvite(db, invite(home.id))
    await insertInvite(db, { ...invite(flat.id, "inv2") })
    await accept(db, "hash-inv1", "u2")
    await accept(db, "hash-inv2", "u2")
    await expect(removeMember(db, home.id, "u2")).resolves.toBe(true)
    await expect(removeMember(db, home.id, "u2")).resolves.toBe(false)
    await expect(store.roleOf(home.id, "u2")).resolves.toBeNull()
    await expect(store.roleOf(flat.id, "u2")).resolves.toBe("editor")
  })
})
