import { newSite } from "@workspace/core"
import type { Site } from "@workspace/core"
import { sql } from "drizzle-orm"
import { describe, expect, it } from "vite-plus/test"
import { users } from "./auth-schema"
import { VersionNotFoundError } from "./history-restore"
import { siteOps } from "./site-schema"
import { createSiteStore } from "./site-store"
import { createTestDatabase } from "./testing"

const pgliteTestTimeout = 60_000

const owner = { userId: "u1", source: "editor" } as const
const phone = { userId: "u2", source: "import" } as const

async function setup() {
  const db = await createTestDatabase()
  await db.insert(users).values([
    { id: "u1", name: "Owner", email: "owner@example.com" },
    { id: "u2", name: "Other", email: "other@example.com" },
  ])
  const store = createSiteStore(db)
  const site = await store.create(newSite("Home"), "u1")
  const rename = async (name: string) => {
    await store.applyOps(
      site.id,
      {
        baseVersion: 1,
        ops: [{ type: "site.rename", name }],
        clientMutationId: name,
      },
      owner
    )
  }
  const current = async (): Promise<Site> => {
    const found = await store.get(site.id)
    if (!found) throw new Error("The site is gone")
    return found
  }
  return { db, store, site, rename, current }
}

describe("site history", { timeout: pgliteTestTimeout }, () => {
  it("reads one sitting as one entry and starts with the new home", async () => {
    const { store, site, rename } = await setup()
    await rename("Fla")
    await rename("Flat")
    await expect(store.history(site.id)).resolves.toMatchObject({
      entries: [
        {
          version: 3,
          kind: "change",
          actor: { id: "u1", name: "Owner" },
          changes: ["Renamed the home from “Home” to “Flat”"],
        },
        { version: 1, kind: "start", changes: [] },
      ],
      next: null,
    })
  })

  it("shows whole homes saved by older phones, and skips unchanged ones", async () => {
    const { store, site, rename, current } = await setup()
    await rename("Flat")
    const stale = { ...(await current()), name: "Home" }
    await store.replace(stale, phone)
    const history = await store.history(site.id)
    expect(history.entries[0]).toMatchObject({
      actor: { name: "Other" },
      changes: ["Renamed the home from “Flat” to “Home”"],
    })
    await store.restore(site.id, 2, owner)
    await expect(current()).resolves.toMatchObject({ name: "Flat" })
    await store.replace(await current(), phone)
    const after = await store.history(site.id)
    expect(after.entries).toHaveLength(4)
    expect(after.entries[0]).toMatchObject({ version: 4, kind: "restore" })
  })

  it("goes back as a new version that can be undone too", async () => {
    const { store, site, rename, current } = await setup()
    await rename("Flat")
    const back = await store.restore(site.id, 1, owner)
    expect(back).toMatchObject({ name: "Home", version: 3 })
    await expect(store.history(site.id)).resolves.toMatchObject({
      entries: [
        { version: 3, kind: "restore", restored: { version: 1 } },
        { version: 2 },
        { version: 1 },
      ],
    })
    await store.restore(site.id, 2, owner)
    await expect(current()).resolves.toMatchObject({ name: "Flat", version: 4 })
  })

  it("does not save anything when the home already looks like that", async () => {
    const { store, site } = await setup()
    const same = await store.restore(site.id, 1, owner)
    expect(same.version).toBe(1)
  })

  it("refuses a version it never saved", async () => {
    const { store, site } = await setup()
    await expect(store.restore(site.id, 9, owner)).rejects.toThrow(
      VersionNotFoundError
    )
  })

  it("keeps the state before the first edit of a home older than this", async () => {
    const { db, store, site, rename, current } = await setup()
    await rename("Flat")
    await db.update(siteOps).set({ doc: null })
    await expect(store.history(site.id)).resolves.toStrictEqual({
      entries: [],
      next: null,
    })
    await rename("Loft")
    const { entries } = await store.history(site.id)
    expect(entries.map((e) => [e.version, e.kind])).toStrictEqual([
      [3, "change"],
      [2, "start"],
    ])
    await store.restore(site.id, 2, owner)
    await expect(current()).resolves.toMatchObject({ name: "Flat" })
  })

  it("pages through older entries without gaps", async () => {
    const { db, store, site, rename } = await setup()
    const count = 25
    await rename("Name 2")
    await db.insert(siteOps).values(
      Array.from({ length: count - 2 }, (_, i) => ({
        siteId: site.id,
        version: i + 3,
        ops: [],
        doc: { ...site, name: `Name ${String(i + 3)}` },
        actorId: "u1",
        source: "editor" as const,
        clientMutationId: `more-${String(i)}`,
      }))
    )
    await db
      .update(siteOps)
      .set({ createdAt: sql`now() + site_ops.version * interval '1 hour'` })
    const first = await store.history(site.id)
    const second = await store.history(site.id, first.next)
    const versions = [...first.entries, ...second.entries].map((e) => e.version)
    expect(versions).toStrictEqual(
      Array.from({ length: count }, (_, i) => count - i)
    )
    expect(second.next).toBeNull()
  })
})
