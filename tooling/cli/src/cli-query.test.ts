import { readFileSync } from "node:fs"
import path from "node:path"

import { describe, expect, it } from "vite-plus/test"
import { z } from "zod"

import { harness, smallFlat } from "./testing"

const unlabelSpare = JSON.stringify([
  {
    type: "switch.update",
    panelId: "panel_main",
    switchId: "sw_f19",
    patch: { label: "" },
  },
])
const dupe =
  '{"type":"switch.update","panelId":"panel_main","switchId":"sw_f2","patch":{"code":"F1"}}'

const answerSchema = z.object({ answer: z.string() }).loose()

async function answer(reply: Promise<unknown>) {
  const { answer: text } = answerSchema.parse(await reply)
  return text
}

async function seededFlat() {
  const h = harness()
  await h.data(["seed", "--scenario", smallFlat])
  return h
}

describe("fio queries", () => {
  it("finds the breaker that feeds a thing", async () => {
    const { data, code } = await seededFlat()
    await expect(data(["which", "last", "dishwasher"])).resolves.toMatchObject({
      results: [{ code: "F2", fedBy: "FI1", location: "Row 1, slot 7" }],
    })
    await expect(
      answer(data(["which", "last", "dishwasher"]))
    ).resolves.toContain("Switch off **F2**")
    await expect(code(["which", "last", "jacuzzi"])).resolves.toBe(3)
  })

  it("tells where a port leads", async () => {
    const { data, code } = await seededFlat()
    await expect(
      data(["port", "site_small_flat", "P3"])
    ).resolves.toMatchObject({
      room: "Hall",
      device: "Wi-Fi access point",
      poe: true,
    })
    await expect(data(["port", "site_small_flat", "5"])).resolves.toMatchObject(
      { spare: true }
    )
    await expect(code(["port", "site_small_flat", "9"])).resolves.toBe(3)
  })

  it("searches by room", async () => {
    const { data } = await seededFlat()
    await expect(data(["search", "last", "bedroom"])).resolves.toMatchObject({
      results: [{ code: "F3" }, { code: "F4" }, { key: "P2" }],
    })
  })

  it("answers questions like the assistant", async () => {
    const { data } = await seededFlat()
    await expect(
      answer(data(["ask", "last", "what is on poe"]))
    ).resolves.toContain("P3: Wi-Fi access point")
  })
})

describe("fio validate", () => {
  it("passes the seed site and fails a warning with --strict", async () => {
    const { data, code } = harness()
    await data(["seed"])
    await expect(data(["validate", "site_seed"])).resolves.toMatchObject({
      errors: 0,
      warnings: 0,
    })
    await data(["apply", "site_seed", unlabelSpare])
    await expect(code(["validate", "site_seed"])).resolves.toBe(0)
    await expect(code(["validate", "site_seed", "--strict"])).resolves.toBe(1)
  })

  it("fails a site with errors, stored or exported", async () => {
    const { data, code, dir } = harness()
    await data(["seed"])
    await data(["apply", "site_seed", dupe])
    await expect(code(["validate", "site_seed"])).resolves.toBe(1)
    await data(["export", "site_seed", "--out", "export.json"])
    expect(readFileSync(path.join(dir, "export.json"), "utf8")).toContain(
      '"fio.site"'
    )
    await expect(code(["validate", "--file", "export.json"])).resolves.toBe(1)
  })

  it("exits 4 for a file that is not a site", async () => {
    const { json } = harness()
    const reply = await json(["validate", "--file", "-"], "{}")
    expect(reply.exitCode).toBe(4)
  })
})
