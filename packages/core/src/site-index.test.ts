import { describe, expect, it } from "vite-plus/test"
import {
  buildSiteIndex,
  createMockAssistant,
  createSeedSite,
  entriesForRoom,
  protectsRange,
  resolveItem,
  searchSite,
  type Site,
} from "./index"

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error("Missing value")
  return value
}

function codes(site: Site, query: string, loose = false) {
  return searchSite(buildSiteIndex(site), query, { loose }).map(
    (r) => r.item.key
  )
}

async function answer(site: Site, question: string) {
  let text = ""
  for await (const chunk of createMockAssistant().ask({
    question,
    history: [],
    site,
  }))
    text += chunk
  return text
}

describe("buildSiteIndex", () => {
  it("links breakers to their RCD both ways", () => {
    const index = buildSiteIndex(createSeedSite())
    const f10 = must(index.byKey.get("F10"))
    const fi2 = must(f10.upstream)
    expect(fi2.code).toBe("FI2")
    expect(fi2.protects).toContain(f10)
  })

  it("resolves point rooms by id", () => {
    const index = buildSiteIndex(createSeedSite())
    const f10 = must(index.byKey.get("F10"))
    expect(f10.points.every((p) => p.room === "Bathroom")).toBe(true)
  })

  it("keeps same-named rooms on different floors apart", () => {
    const site = createSeedSite()
    const first = must(site.floors[0])
    const second = must(site.floors[1])
    const bath = must(
      site.floors.flatMap((f) => f.rooms).find((r) => r.name === "Bathroom")
    )
    const other = first.rooms.some((r) => r.id === bath.id) ? second : first
    other.rooms.push({ id: "room_bath2", name: "Bathroom" })
    const f1 = must(site.panels[0]?.modules.find((m) => m.code === "F1"))
    f1.points.push({
      id: "pt_bath2",
      roomId: "room_bath2",
      name: "Mirror light",
      kind: "light",
    })
    const index = buildSiteIndex(site)
    const baths = index.rooms.filter((r) => r.name === "Bathroom")
    expect(baths.map((r) => r.id).sort()).toEqual(
      [bath.id, "room_bath2"].sort()
    )
    expect(new Set(baths.map((r) => r.slug)).size).toBe(2)
    expect(
      entriesForRoom(index, "room_bath2").map((e) => e.module?.code)
    ).toEqual(["F1"])
    expect(
      entriesForRoom(index, bath.id).some((e) => e.module?.code === "F1")
    ).toBe(false)
  })

  it("gives a duplicate code in one panel the next free key", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f1 = must(panel.modules.find((m) => m.code === "F1"))
    panel.modules.push({ ...structuredClone(f1), id: "mod_f1_dup" })
    const index = buildSiteIndex(site)
    expect(index.byKey.get("F1~2")?.id).toBe("mod_f1_dup")
    expect(index.byKey.has("F1~1")).toBe(false)
  })

  it("qualifies a code that repeats on a second panel", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    site.panels.push({ ...structuredClone(panel), id: "panel_garage" })
    const index = buildSiteIndex(site)
    expect(index.byKey.get("F1")?.panelId).toBe(panel.id)
    expect(index.byKey.get("F1~2")?.panelId).toBe("panel_garage")
  })
})

describe("resolveItem", () => {
  const index = buildSiteIndex(createSeedSite())

  it("finds modules case-insensitively", () => {
    expect(resolveItem(index, "fi1")?.key).toBe("FI1")
  })

  it("finds used and spare ports and rejects out-of-range ones", () => {
    expect(resolveItem(index, "P12")).toMatchObject({ type: "port", n: 12 })
    expect(resolveItem(index, "port 20")).toMatchObject({
      type: "port",
      port: null,
    })
    expect(resolveItem(index, "P99")).toBeNull()
  })
})

describe("searchSite", () => {
  const site = createSeedSite()

  it("finds the breaker for a light by room and name", () => {
    expect(codes(site, "bathroom mirror light")).toEqual(["F10"])
  })

  it("puts a typed code first", () => {
    expect(codes(site, "F10")[0]).toBe("F10")
  })

  it("ignores filler words in questions", () => {
    expect(codes(site, "which breaker for the bathroom mirror light?")).toEqual(
      ["F10"]
    )
  })

  it("falls back to the best partial match only when loose", () => {
    const question = "TV in the living room or the kitchen"
    expect(codes(site, question)).toEqual([])
    expect(codes(site, question, true)).toContain("F6")
  })
})

describe("protectsRange", () => {
  it("lists breakers exactly when they are not contiguous", () => {
    const index = buildSiteIndex(createSeedSite())
    const fi2 = must(index.byKey.get("FI2"))
    const range = protectsRange(fi2, index)
    for (const m of fi2.protects) expect(range).toContain(m.code)
    expect(range).not.toContain("F16")
  })
})

describe("createMockAssistant", () => {
  it("names the breaker and the RCD fallback", async () => {
    const text = await answer(
      createSeedSite(),
      "Which breaker do I switch off for the bathroom mirror light?"
    )
    expect(text).toContain("F10")
    expect(text).toContain("FI2")
    expect(text).toContain("voltage tester")
  })

  it("names the breaker for the kitchen sockets", async () => {
    const site = createSeedSite()
    const breaker = must(
      buildSiteIndex(site).breakers.find((m) =>
        m.points.some((p) => p.room === "Kitchen" && p.kind === "socket")
      )
    )
    const text = await answer(site, "Which breaker for the kitchen sockets?")
    expect(text).toContain(`Switch off **${breaker.code}**`)
  })

  it("stops streaming when aborted mid-answer", async () => {
    const controller = new AbortController()
    const chunks: string[] = []
    const run = (async () => {
      for await (const chunk of createMockAssistant().ask({
        question: "Which breaker for the kitchen sockets?",
        history: [],
        site: createSeedSite(),
        signal: controller.signal,
      })) {
        chunks.push(chunk)
        if (chunks.length === 2) controller.abort()
      }
    })()
    await expect(run).rejects.toBeDefined()
    expect(chunks).toHaveLength(2)
  })

  it("lists PoE ports", async () => {
    const text = await answer(createSeedSite(), "Which ports use PoE?")
    expect(text).toContain("P12")
  })

  it("stops when aborted", async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(
      (async () => {
        for await (const chunk of createMockAssistant().ask({
          question: "F10",
          history: [],
          site: createSeedSite(),
          signal: controller.signal,
        }))
          expect(chunk).toBe("")
      })()
    ).rejects.toBeDefined()
  })
})
