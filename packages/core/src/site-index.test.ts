import { describe, expect, it } from "vite-plus/test"

import { createMockAssistant } from "./ask"
import type { Site } from "./schema"
import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"
import type { PointView } from "./site-index"
import {
  entriesForRoom,
  protectsRange,
  resolveItem,
  searchSite,
} from "./site-search"
import { must } from "./testing"

function keys(site: Site, query: string, loose = false) {
  return searchSite(buildSiteIndex(site), query, { loose }).map(
    (r) => r.item.key
  )
}

async function collect(chunks: AsyncIterable<string>) {
  const parts: string[] = []
  for await (const chunk of chunks) {
    parts.push(chunk)
  }
  return parts.join("")
}

async function answer(site: Site, question: string) {
  const text = await collect(
    createMockAssistant().ask({ question, history: [], site })
  )
  return text
}

function isKitchenSocket(point: PointView) {
  return point.room === "Kitchen" && point.kind === "socket"
}

function kitchenSocketBreaker(site: Site) {
  return must(
    buildSiteIndex(site).breakers.find((m) => m.points.some(isKitchenSocket))
  )
}

function siteWithSecondBathroom() {
  const site = createSeedSite()
  const [ground, first] = site.floors
  const bath = must(
    site.floors.flatMap((f) => f.rooms).find((r) => r.name === "Bathroom")
  )
  const groundHasBath = must(ground).rooms.some((r) => r.id === bath.id)
  const other = must(groundHasBath ? first : ground)
  other.rooms.push({ id: "room_bath2", name: "Bathroom" })
  const f1 = must(site.panels[0]?.modules.find((m) => m.code === "F1"))
  f1.points.push({
    id: "pt_bath2",
    roomId: "room_bath2",
    name: "Mirror light",
    kind: "light",
  })
  return { site, bathId: bath.id }
}

describe("site index building", () => {
  it("links breakers to their RCD both ways", () => {
    const index = buildSiteIndex(createSeedSite())
    const f10 = must(index.byKey.get("F10"))
    const fi2 = must(f10.upstream)
    expect(fi2.code).toBe("FI2")
    expect(fi2.protects).toContain(f10)
  })

  it("resolves point rooms by id", () => {
    const index = buildSiteIndex(createSeedSite())
    const rooms = must(index.byKey.get("F10")).points.map((p) => p.room)
    expect(new Set(rooms)).toStrictEqual(new Set(["Bathroom"]))
  })

  it("keeps same-named rooms on different floors apart", () => {
    const { site, bathId } = siteWithSecondBathroom()
    const index = buildSiteIndex(site)
    const baths = index.rooms.filter((r) => r.name === "Bathroom")
    expect(baths.map((r) => r.id).toSorted()).toStrictEqual(
      [bathId, "room_bath2"].toSorted()
    )
    expect(new Set(baths.map((r) => r.slug)).size).toBe(2)
    const second = entriesForRoom(index, "room_bath2")
    expect(second.map((e) => e.module?.code)).toStrictEqual(["F1"])
    const first = entriesForRoom(index, bathId)
    expect(first.map((e) => e.module?.code)).not.toContain("F1")
  })

  it("gives a duplicate code in one panel the next free key", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f1 = must(panel.modules.find((m) => m.code === "F1"))
    panel.modules.push({ ...structuredClone(f1), id: "mod_f1_dup" })
    const index = buildSiteIndex(site)
    expect(index.byKey.get("F1~2")?.id).toBe("mod_f1_dup")
    expect([...index.byKey.keys()]).not.toContain("F1~1")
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

describe("item lookup", () => {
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

describe("site search", () => {
  const site = createSeedSite()

  it("finds the breaker for a light by room and name", () => {
    expect(keys(site, "bathroom mirror light")).toStrictEqual(["F10"])
  })

  it("puts a typed code first", () => {
    expect(keys(site, "F10")[0]).toBe("F10")
  })

  it("ignores filler words in questions", () => {
    expect(
      keys(site, "which breaker for the bathroom mirror light?")
    ).toStrictEqual(["F10"])
  })

  it("falls back to the best partial match only when loose", () => {
    const question = "TV in the living room or the kitchen"
    expect(keys(site, question)).toStrictEqual([])
    expect(keys(site, question, true)).toContain("F6")
  })
})

describe("protection lists", () => {
  it("lists breakers exactly when they are not contiguous", () => {
    const index = buildSiteIndex(createSeedSite())
    const fi2 = must(index.byKey.get("FI2"))
    const range = protectsRange(fi2, index)
    const missing = fi2.protects.filter((m) => !range.includes(m.code))
    expect(missing).toStrictEqual([])
    expect(range).not.toContain("F16")
  })
})

describe("mock assistant", () => {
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
    const breaker = kitchenSocketBreaker(site)
    const text = await answer(site, "Which breaker for the kitchen sockets?")
    expect(text).toContain(`Switch off **${breaker.code}**`)
  })

  it("lists PoE ports", async () => {
    const text = await answer(createSeedSite(), "Which ports use PoE?")
    expect(text).toContain("P12")
  })

  it("rejects when aborted before it starts", async () => {
    const controller = new AbortController()
    controller.abort()
    const run = collect(
      createMockAssistant().ask({
        question: "F10",
        history: [],
        site: createSeedSite(),
        signal: controller.signal,
      })
    )
    await expect(run).rejects.toThrow("cancelled")
  })

  it("stops streaming when aborted mid-answer", async () => {
    const controller = new AbortController()
    const chunks: string[] = []
    const stream = createMockAssistant().ask({
      question: "Which breaker for the kitchen sockets?",
      history: [],
      site: createSeedSite(),
      signal: controller.signal,
    })
    async function consume() {
      for await (const chunk of stream) {
        chunks.push(chunk)
        controller.abort()
      }
    }
    await expect(consume()).rejects.toThrow("cancelled")
    expect(chunks).toHaveLength(1)
  })
})
