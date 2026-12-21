import { newSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { users } from "./auth-schema"
import {
  findShareLinkByHash,
  insertShareLink,
  listShareLinks,
  revokeShareLink,
} from "./share-store"
import { createSiteStore } from "./site-store"
import { createTestDatabase } from "./testing"

const pgliteTestTimeout = 30_000
const revokedAt = new Date("2026-12-21T10:00:00.000Z")

async function setup() {
  const db = await createTestDatabase()
  await db
    .insert(users)
    .values([{ id: "u1", name: "Owner", email: "owner@example.com" }])
  const store = createSiteStore(db)
  const home = await store.create(newSite("Home"), "u1")
  const flat = await store.create(newSite("Flat"), "u1")
  return { db, home, flat }
}

function link(siteId: string, id: string) {
  return {
    id,
    siteId,
    name: `Link ${id}`,
    tokenHash: `hash-${id}`,
    visibility: "full" as const,
    expiresAt: null,
    createdBy: "u1",
  }
}

describe("share store", { timeout: pgliteTestTimeout }, () => {
  it("never returns the token hash", async () => {
    const { db, home } = await setup()
    const created = await insertShareLink(db, link(home.id, "l1"))
    const found = await findShareLinkByHash(db, "hash-l1")
    const listed = await listShareLinks(db, home.id)
    for (const row of [created, found, ...listed]) {
      expect(row).not.toHaveProperty("tokenHash")
    }
    expect(found).toMatchObject({ id: "l1", siteId: home.id, revokedAt: null })
  })

  it("finds nothing for an unknown hash", async () => {
    const { db, home } = await setup()
    await insertShareLink(db, link(home.id, "l1"))
    await expect(findShareLinkByHash(db, "hash-l2")).resolves.toBeNull()
  })

  it("lists only the site's own links", async () => {
    const { db, home, flat } = await setup()
    await insertShareLink(db, link(home.id, "l1"))
    await insertShareLink(db, link(flat.id, "l2"))
    const listed = await listShareLinks(db, home.id)
    expect(listed.map((l) => l.id)).toStrictEqual(["l1"])
  })

  it("revokes a link only through its own site", async () => {
    const { db, home, flat } = await setup()
    await insertShareLink(db, link(home.id, "l1"))
    await expect(
      revokeShareLink(db, { siteId: flat.id, linkId: "l1" }, revokedAt)
    ).resolves.toBe(false)
    await expect(findShareLinkByHash(db, "hash-l1")).resolves.toMatchObject({
      revokedAt: null,
    })
    await expect(
      revokeShareLink(db, { siteId: home.id, linkId: "l1" }, revokedAt)
    ).resolves.toBe(true)
    await expect(findShareLinkByHash(db, "hash-l1")).resolves.toMatchObject({
      revokedAt,
    })
  })
})
