import { importSite, newSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { users } from "./auth-schema"
import { backupSites, expiredBackupPrefixes } from "./backup"
import { createSiteStore } from "./site-store"
import { createTestDatabase } from "./testing"

const pgliteTestTimeout = 30_000

describe("backups", { timeout: pgliteTestTimeout }, () => {
  it("writes every site as fio.site JSON and a manifest", async () => {
    const db = await createTestDatabase()
    await db
      .insert(users)
      .values({ id: "u1", name: "O", email: "o@example.com" })
    const store = createSiteStore(db)
    const a = await store.create(newSite("A"), "u1")
    const b = await store.create(newSite("B"), "u1")
    const written = new Map<string, string>()
    const result = await backupSites(
      db,
      async (key, body) => {
        await Promise.resolve()
        written.set(key, body)
      },
      new Date("2026-12-20T03:17:00.000Z")
    )
    expect(result).toStrictEqual({ prefix: "backups/2026-12-20", sites: 2 })
    const restored = importSite(
      String(written.get(`backups/2026-12-20/sites/${a.id}.json`))
    )
    expect(restored.name).toBe("A")
    expect(written.has(`backups/2026-12-20/sites/${b.id}.json`)).toBe(true)
    expect(written.get("backups/2026-12-20/manifest.json")).toContain(
      '"sites":2'
    )
  })

  it("expires backup days older than 30 days", () => {
    const now = new Date("2026-12-21T03:17:00.000Z")
    expect(
      expiredBackupPrefixes(
        [
          "backups/2026-11-20/",
          "backups/2026-11-21/",
          "backups/2026-11-22/",
          "backups/2026-12-20/",
          "other/",
        ],
        now
      )
    ).toStrictEqual(["backups/2026-11-20/", "backups/2026-11-21/"])
  })
})
