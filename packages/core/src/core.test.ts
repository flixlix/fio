import { describe, expect, it } from "vite-plus/test"
import {
  addModulesOp,
  applyOps,
  createLocalStorageRepository,
  createMemoryRepository,
  createSeedSite,
  duplicateModuleOp,
  expandCodes,
  expandNumbers,
  exportSite,
  findModuleByCode,
  guessModuleType,
  importSite,
  layoutPanel,
  newSite,
  nextCode,
  OpError,
  proposeEdits,
  siteIssues,
  siteSchema,
  siteStats,
  type StorageLike,
} from "./index"

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error("Missing value")
  return value
}

describe("codes", () => {
  it("expands ranges and lists", () => {
    expect(expandCodes("F1-F4")).toEqual(["F1", "F2", "F3", "F4"])
    expect(expandCodes("F1..3, FI1 FI2")).toEqual([
      "F1",
      "F2",
      "F3",
      "FI1",
      "FI2",
    ])
    expect(expandCodes("F1 – F3")).toEqual(["F1", "F2", "F3"])
    expect(expandCodes("F01-F03")).toEqual(["F01", "F02", "F03"])
    expect(expandCodes("Q1")).toEqual(["Q1"])
    expect(expandNumbers("1-3, 7")).toEqual([1, 2, 3, 7])
    expect(() => expandCodes("F1-F500")).toThrow(RangeError)
  })

  it("guesses module types", () => {
    expect(guessModuleType("F12")).toBe("breaker")
    expect(guessModuleType("FI2")).toBe("rcd")
    expect(guessModuleType("Q1")).toBe("main")
    expect(guessModuleType("SPD")).toBe("other")
  })

  it("suggests the next code", () => {
    expect(nextCode(["F1", "F9", "FI1"], "F")).toBe("F10")
    expect(nextCode([], "FI")).toBe("FI1")
  })
})

describe("seed", () => {
  it("is valid and realistic", () => {
    const site = createSeedSite()
    expect(siteSchema.parse(site)).toEqual(site)
    const stats = siteStats(site)
    expect(stats.breakers).toBeGreaterThanOrEqual(18)
    expect(stats.rcds).toBe(2)
    expect(stats.portsInUse).toBe(14)
    expect(siteIssues(site).filter((i) => i.level === "error")).toEqual([])
    expect(siteIssues(site).filter((i) => i.code === "row-overflow")).toEqual(
      []
    )
  })

  it("lays out rows by units", () => {
    const rows = layoutPanel(must(createSeedSite().panels[0]))
    expect(rows).toHaveLength(3)
    expect(rows[0]?.modules.map((m) => m.slot)).toEqual([1, 4, 5, 7, 8, 9, 12])
  })
})

describe("ops", () => {
  it("bulk adds modules and skips duplicates", () => {
    const site = newSite("Test")
    const panel = must(site.panels[0])
    const first = addModulesOp(panel, expandCodes("FI1 F1-F3"), { row: 1 })
    const next = applyOps(site, [must(first.op)])
    expect(next.panels[0]?.modules.map((m) => m.code)).toEqual([
      "FI1",
      "F1",
      "F2",
      "F3",
    ])
    const again = addModulesOp(must(next.panels[0]), ["F3", "F4"], { row: 2 })
    expect(again.skipped).toEqual(["F3"])
    const after = applyOps(next, [must(again.op)])
    expect(after.panels[0]?.rowCount).toBe(2)
    expect(site.panels[0]?.modules).toHaveLength(0)
  })

  it("assigns RCDs and clears them when the RCD is removed", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f19 = must(findModuleByCode(panel, "F19"))
    const fi1 = must(findModuleByCode(panel, "FI1"))
    let next = applyOps(site, [
      {
        type: "rcd.assign",
        panelId: panel.id,
        rcdId: fi1.id,
        moduleIds: [f19.id],
      },
    ])
    expect(findModuleByCode(must(next.panels[0]), "F19")?.rcdId).toBe(fi1.id)
    next = applyOps(next, [
      { type: "module.remove", panelId: panel.id, moduleIds: [fi1.id] },
    ])
    expect(next.panels[0]?.modules.some((m) => m.rcdId === fi1.id)).toBe(false)
    expect(() =>
      applyOps(site, [
        { type: "rcd.assign", panelId: panel.id, rcdId: f19.id, moduleIds: [] },
      ])
    ).toThrow(OpError)
  })

  it("moves modules between rows", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f1 = must(findModuleByCode(panel, "F1"))
    const next = applyOps(site, [
      {
        type: "module.move",
        panelId: panel.id,
        moduleId: f1.id,
        row: 3,
        index: 0,
      },
    ])
    const row3 = layoutPanel(must(next.panels[0]))[2]?.modules.map(
      (m) => m.module.code
    )
    expect(row3?.[0]).toBe("F1")
  })

  it("duplicates with the next free code", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const op = must(
      duplicateModuleOp(panel, must(findModuleByCode(panel, "F19")).id)
    )
    const next = applyOps(site, [op])
    const copy = must(findModuleByCode(must(next.panels[0]), "F20"))
    expect(copy.label).toBe("Spare")
    expect(copy.row).toBe(3)
  })

  it("unlinks points when a room is removed", () => {
    const site = createSeedSite()
    const next = applyOps(site, [
      { type: "room.remove", roomId: "room_kitchen" },
    ])
    const pts = must(next.panels[0]).modules.flatMap((m) => m.points)
    expect(pts.some((p) => p.roomId === "room_kitchen")).toBe(false)
    expect(siteIssues(next).filter((i) => i.code === "missing-room")).toEqual(
      []
    )
  })

  it("upserts ports and grows the cabinet", () => {
    const site = createSeedSite()
    const next = applyOps(site, [
      {
        type: "port.set",
        cabinetId: "cab_main",
        n: 30,
        patch: { device: "Camera", poe: true },
      },
    ])
    expect(next.cabinets[0]?.portCount).toBe(30)
    expect(next.cabinets[0]?.ports.at(-1)).toMatchObject({ n: 30, poe: true })
  })
})

describe("io", () => {
  it("round-trips the fio export", () => {
    const site = createSeedSite()
    expect(importSite(exportSite(site))).toEqual(site)
  })

  it("imports the prototype format", () => {
    const site = importSite(
      JSON.stringify({
        site: {
          name: "Proto",
          portCount: 8,
          floors: [{ name: "EG", rooms: ["Küche"] }],
        },
        modules: [
          {
            id: "a",
            code: "FI1",
            type: "rcd",
            row: 1,
            pos: 0,
            units: 2,
            rcd: null,
            points: [],
          },
          {
            id: "b",
            code: "F1",
            type: "breaker",
            rating: "B16",
            label: "Küche",
            row: 1,
            pos: 1,
            units: 1,
            rcd: "a",
            points: [
              { room: "Küche", name: "Steckdosen", kind: "socket" },
              { room: "Garage", name: "Licht", kind: "light" },
            ],
          },
        ],
        ports: [{ n: 3, room: "Küche", jack: "A", device: "", poe: false }],
      })
    )
    const panel = must(site.panels[0])
    expect(panel.modules.map((m) => m.code)).toEqual(["FI1", "F1"])
    expect(panel.modules[1]?.rcdId).toBe(panel.modules[0]?.id)
    expect(site.floors.map((f) => f.name)).toEqual(["EG", "Other rooms"])
    expect(site.cabinets[0]?.portCount).toBe(8)
    expect(siteIssues(site).filter((i) => i.level === "error")).toEqual([])
  })

  it("rejects garbage", () => {
    expect(() => importSite("nope")).toThrow("not valid JSON")
    expect(() =>
      importSite(JSON.stringify({ format: "fio.site", site: {} }))
    ).toThrow("not a valid fio site")
  })
})

describe("repositories", () => {
  const fixedNow = () => new Date("2026-12-20T10:00:00.000Z")

  it("stores in memory", async () => {
    const repo = createMemoryRepository([], { now: fixedNow })
    const events: string[] = []
    repo.subscribe((e) => events.push(e.type))
    const saved = await repo.save(createSeedSite())
    expect(saved.updatedAt).toBe("2026-12-20T10:00:00.000Z")
    expect(await repo.list()).toHaveLength(1)
    await repo.remove(saved.id)
    expect(await repo.get(saved.id)).toBeNull()
    expect(events).toEqual(["saved", "removed"])
  })

  it("applies ops with versions, idempotency and conflicts", async () => {
    const repo = createMemoryRepository([], { now: fixedNow })
    const created = await repo.save(createSeedSite())
    expect(created.version).toBe(1)
    const rename = { type: "site.rename", name: "Renamed" } as const
    const first = await repo.applyOps(created.id, {
      baseVersion: 1,
      ops: [rename],
      clientMutationId: "m1",
    })
    expect(first).toMatchObject({ version: 2, site: { name: "Renamed" } })
    const replay = await repo.applyOps(created.id, {
      baseVersion: 1,
      ops: [rename],
      clientMutationId: "m1",
    })
    expect(replay).toMatchObject({ version: 2 })
    const stale = await repo.applyOps(created.id, {
      baseVersion: 1,
      ops: [{ type: "room.rename", roomId: "room_kitchen", name: "Cuisine" }],
      clientMutationId: "m2",
    })
    expect(stale).toMatchObject({ version: 3 })
    const conflict = await repo.applyOps(created.id, {
      baseVersion: 3,
      ops: [{ type: "room.rename", roomId: "room_gone", name: "X" }],
      clientMutationId: "m3",
    })
    expect(conflict).toMatchObject({
      conflict: { version: 3, error: "Room room_gone not found" },
    })
    expect((await repo.get(created.id))?.version).toBe(3)
  })

  it("stores in localStorage-like storage", async () => {
    const data = new Map<string, string>()
    const storage: StorageLike = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    }
    const repo = createLocalStorageRepository({ storage, now: fixedNow })
    await repo.save(createSeedSite())
    const again = createLocalStorageRepository({ storage })
    expect((await again.list())[0]?.name).toBe("Lindenweg 12")
    expect(
      (await again.get("site_seed"))?.panels[0]?.modules.length
    ).toBeGreaterThan(20)
  })
})

describe("mock AI editor", () => {
  it("turns plain language into breaker edits", () => {
    const site = createSeedSite()
    const proposal = proposeEdits({
      site,
      text: "F19 is the workshop compressor and the bench lights, behind FI1",
    })
    const next = applyOps(site, proposal.ops)
    const f19 = must(findModuleByCode(must(next.panels[0]), "F19"))
    expect(f19.points.map((p) => [p.name, p.kind, p.roomId])).toEqual([
      ["Compressor", "appliance", "room_workshop"],
      ["Bench lights", "light", "room_workshop"],
    ])
    expect(f19.rcdId).toBe("mod_fi1")
  })

  it("labels a fresh breaker from its points", () => {
    const site = newSite("Test")
    const withRoom = applyOps(site, [
      {
        type: "floor.add",
        floor: {
          id: "f",
          name: "Ground",
          rooms: [{ id: "k", name: "Kitchen" }],
        },
      },
    ])
    const proposal = proposeEdits({
      site: withRoom,
      text: "F7 is the kitchen sockets and the dishwasher",
    })
    const next = applyOps(withRoom, proposal.ops)
    const f7 = must(findModuleByCode(must(next.panels[0]), "F7"))
    expect(f7.label).toBe("Kitchen sockets, dishwasher")
    expect(f7.points.map((p) => p.kind)).toEqual(["socket", "appliance"])
  })

  it("handles ports and ratings", () => {
    const site = createSeedSite()
    const proposal = proposeEdits({
      site,
      text: "Port 15 garage workbench poe camera. Port 16-17 office. F18 B10",
    })
    const next = applyOps(site, proposal.ops)
    expect(next.cabinets[0]?.ports.find((p) => p.n === 15)).toMatchObject({
      poe: true,
    })
    expect(next.cabinets[0]?.ports.find((p) => p.n === 17)?.roomId).toBe(
      "room_office"
    )
    expect(findModuleByCode(must(next.panels[0]), "F18")?.rating).toBe("B10")
  })
})
