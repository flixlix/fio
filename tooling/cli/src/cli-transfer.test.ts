import { describe, expect, it } from "vite-plus/test"
import { z } from "zod"

import { harness } from "./testing"

const storageSchema = z.object({
  "fio:sites": z.string(),
  "fio:site:site_seed": z.string(),
})

describe("fio transfer", () => {
  it("round-trips export and import between targets", async () => {
    const source = harness()
    const other = harness()
    await source.data(["seed", "--id", "site_copy", "--name", "Copy"])
    const exported = await source.run(["export", "site_copy"])
    await expect(
      other.data(["import", "-"], exported.out)
    ).resolves.toMatchObject({
      id: "site_copy",
      name: "Copy",
    })
  })

  it("prints localStorage entries the web app can load", async () => {
    const { data } = harness()
    await data(["seed"])
    const storage = storageSchema.parse(await data(["storage", "all"]))
    expect(Object.keys(storage).toSorted()).toStrictEqual([
      "fio:site:site_seed",
      "fio:sites",
    ])
    expect(JSON.parse(storage["fio:sites"])).toMatchObject([
      { id: "site_seed", version: 1 },
    ])
  })

  it("turns a sentence into ops with the mock AI editor", async () => {
    const { data } = harness()
    await data(["seed"])
    await expect(
      data([
        "propose",
        "site_seed",
        "Port 20 office desk, PoE phone",
        "--apply",
      ])
    ).resolves.toMatchObject({
      proposal: { ops: [{ type: "port.set", n: 20 }] },
    })
    await expect(data(["port", "site_seed", "20"])).resolves.toMatchObject({
      room: "Office",
      poe: true,
    })
  })

  it("prints schemas", async () => {
    const { run, data, code } = harness()
    const ops = await run(["schema", "ops"])
    expect(ops.out).toContain("switch.update: panelId, switchId, patch")
    await expect(data(["schema", "scenario"])).resolves.toHaveProperty(
      "properties.panels"
    )
    await expect(code(["schema", "nope"])).resolves.toBe(2)
  })
})
