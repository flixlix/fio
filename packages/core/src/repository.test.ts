import { describe, expect, it } from "vite-plus/test"
import { createSeedSite } from "./seed"
import { createLocalStorageRepository, createMemoryRepository } from "./stores"
import { fixedNow, memoryStorage } from "./testing"

const rename = { type: "site.rename", name: "Renamed" } as const

describe("repositories", () => {
  it("stores in memory", async () => {
    const repo = createMemoryRepository([], { now: fixedNow })
    const events: string[] = []
    repo.subscribe((e) => {
      events.push(e.type)
    })
    const saved = await repo.save(createSeedSite())
    expect(saved.updatedAt).toBe("2026-12-20T10:00:00.000Z")
    await expect(repo.list()).resolves.toHaveLength(1)
    await repo.remove(saved.id)
    await expect(repo.get(saved.id)).resolves.toBeNull()
    expect(events).toStrictEqual(["saved", "removed"])
  })

  it("applies ops with versions and idempotency", async () => {
    const repo = createMemoryRepository([], { now: fixedNow })
    const created = await repo.save(createSeedSite())
    const input = { baseVersion: 1, ops: [rename], clientMutationId: "m1" }
    const first = await repo.applyOps(created.id, input)
    const replay = await repo.applyOps(created.id, input)
    expect(created.version).toBe(1)
    expect(first).toMatchObject({ version: 2, site: { name: "Renamed" } })
    expect(replay).toMatchObject({ version: 2 })
  })

  it("rebases stale edits and reports conflicts", async () => {
    const repo = createMemoryRepository([createSeedSite()], { now: fixedNow })
    await repo.applyOps("site_seed", {
      baseVersion: 0,
      ops: [rename],
      clientMutationId: "m1",
    })
    const stale = await repo.applyOps("site_seed", {
      baseVersion: 0,
      ops: [{ type: "room.rename", roomId: "room_kitchen", name: "Cuisine" }],
      clientMutationId: "m2",
    })
    const conflict = await repo.applyOps("site_seed", {
      baseVersion: 2,
      ops: [{ type: "room.rename", roomId: "room_gone", name: "X" }],
      clientMutationId: "m3",
    })
    const latest = await repo.get("site_seed")
    expect(stale).toMatchObject({ version: 2 })
    expect(conflict).toMatchObject({
      conflict: { version: 2, error: "Room room_gone not found" },
    })
    expect(latest?.version).toBe(2)
  })

  it("stores in localStorage-like storage", async () => {
    const storage = memoryStorage()
    const repo = createLocalStorageRepository({ storage, now: fixedNow })
    await repo.save(createSeedSite())
    const again = createLocalStorageRepository({ storage })
    const list = await again.list()
    const site = await again.get("site_seed")
    expect(list[0]?.name).toBe("Lindenweg 12")
    expect(site?.panels[0]?.switches.length).toBeGreaterThan(20)
  })
})
