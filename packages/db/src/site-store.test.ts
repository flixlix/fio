import { newSite } from "@workspace/core"
import type { Op } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { users } from "./auth-schema"
import { createSiteStore } from "./site-store"
import { createTestDatabase } from "./testing"

const pgliteTestTimeout = 30_000

const owner = { userId: "u1", source: "editor" } as const

function rename(name: string): Op[] {
  return [{ type: "site.rename", name }]
}

async function setup() {
  const db = await createTestDatabase()
  await db.insert(users).values([
    { id: "u1", name: "Owner", email: "owner@example.com" },
    { id: "u2", name: "Other", email: "other@example.com" },
  ])
  const store = createSiteStore(db)
  const site = await store.create(newSite("Home"), "u1")
  return { store, site }
}

describe("site store", { timeout: pgliteTestTimeout }, () => {
  it("creates a site owned by the creator at version 1", async () => {
    const { store, site } = await setup()
    expect(site.version).toBe(1)
    await expect(store.roleOf(site.id, "u1")).resolves.toBe("owner")
    await expect(store.roleOf(site.id, "u2")).resolves.toBeNull()
    await expect(store.listForUser("u1")).resolves.toMatchObject([
      { id: site.id, role: "owner" },
    ])
    await expect(store.listForUser("u2")).resolves.toStrictEqual([])
  })

  it("applies ops, bumps the version and logs them", async () => {
    const { store, site } = await setup()
    const result = await store.applyOps(
      site.id,
      { baseVersion: 1, ops: rename("Flat"), clientMutationId: "m1" },
      owner
    )
    expect(result).toMatchObject({ version: 2, site: { name: "Flat" } })
    await expect(store.get(site.id)).resolves.toMatchObject({ name: "Flat" })
    const history = await store.history(site.id, 10)
    expect(history.map((h) => [h.version, h.source])).toStrictEqual([
      [2, "editor"],
      [1, "import"],
    ])
  })

  it("ignores a repeated client mutation id", async () => {
    const { store, site } = await setup()
    const input = { baseVersion: 1, ops: rename("A"), clientMutationId: "m1" }
    await store.applyOps(site.id, input, owner)
    const again = await store.applyOps(
      site.id,
      { ...input, ops: rename("B") },
      owner
    )
    expect(again).toMatchObject({ version: 2 })
    await expect(store.get(site.id)).resolves.toMatchObject({ name: "A" })
  })

  it("rebases ops sent against an older version", async () => {
    const { store, site } = await setup()
    const write = { baseVersion: 1, ops: rename("A"), clientMutationId: "m1" }
    await store.applyOps(site.id, write, owner)
    const stale = await store.applyOps(
      site.id,
      { ...write, ops: rename("B"), clientMutationId: "m2" },
      owner
    )
    expect(stale).toMatchObject({ version: 3, site: { name: "B" } })
  })

  it("returns a conflict when an op no longer applies", async () => {
    const { store, site } = await setup()
    const result = await store.applyOps(
      site.id,
      {
        baseVersion: 1,
        ops: [{ type: "floor.rename", floorId: "missing", name: "X" }],
        clientMutationId: "m1",
      },
      owner
    )
    expect(result).toMatchObject({ conflict: { version: 1 } })
    await expect(store.get(site.id)).resolves.toMatchObject({ version: 1 })
  })

  it("serialises concurrent writers without losing any", async () => {
    const { store, site } = await setup()
    const results = await Promise.all(
      ["m1", "m2", "m3"].map(async (id) => {
        const input = { baseVersion: 1, ops: rename(id), clientMutationId: id }
        const result = await store.applyOps(site.id, input, owner)
        return result
      })
    )
    expect(results).toHaveLength(3)
    await expect(store.get(site.id)).resolves.toMatchObject({ version: 4 })
    await expect(store.history(site.id, 10)).resolves.toHaveLength(4)
  })

  it("replaces a whole site as an import", async () => {
    const { store, site } = await setup()
    const replaced = await store.replace(
      { ...site, name: "Imported" },
      { userId: "u1", source: "import" }
    )
    expect(replaced.version).toBe(2)
    await expect(store.get(site.id)).resolves.toMatchObject({
      name: "Imported",
    })
  })

  it("removes a site with its members and ops", async () => {
    const { store, site } = await setup()
    await store.remove(site.id)
    await expect(store.get(site.id)).resolves.toBeNull()
    await expect(store.listForUser("u1")).resolves.toStrictEqual([])
  })
})
