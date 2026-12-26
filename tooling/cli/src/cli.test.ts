import { readdirSync } from "node:fs"
import path from "node:path"

import { describe, expect, it } from "vite-plus/test"

import { commands } from "./commands"
import { harness } from "./testing"

describe("fio help and usage", () => {
  it("names every command and exit code", async () => {
    const { run } = harness()
    const { code, out } = await run(["--help"])
    expect(code).toBe(0)
    expect(commands.filter((c) => !out.includes(`  ${c.name} `))).toStrictEqual(
      []
    )
    expect(out).toContain("Exit codes")
  })

  it("explains each command with options and examples", async () => {
    const { run } = harness()
    const { out } = await run(["apply", "--help"])
    expect(out).toContain("--dry-run")
    expect(out).toContain("Examples")
    const viaHelp = await run(["help", "apply"])
    expect(viaHelp.out).toBe(out)
  })

  it("exits 2 on unknown commands, options and wrong arity", async () => {
    const { code, json } = harness()
    await expect(code(["frobnicate"])).resolves.toBe(2)
    await expect(code(["list", "--bogus"])).resolves.toBe(2)
    const reply = await json(["which", "site_seed"])
    expect(reply).toMatchObject({
      ok: false,
      exitCode: 2,
      error: { code: "usage" },
    })
  })
})

describe("fio sites", () => {
  it("seeds the example site into the file store", async () => {
    const { dir, json } = harness()
    const reply = await json(["seed"])
    expect(reply).toMatchObject({ ok: true, exitCode: 0 })
    expect(readdirSync(path.join(dir, "sites"))).toStrictEqual([
      "site_seed.json",
    ])
  })

  it("lists and shows sites by id, name or last", async () => {
    const { data, run, code } = harness()
    await data(["seed"])
    await expect(data(["list"])).resolves.toStrictEqual([
      {
        id: "site_seed",
        name: "Lindenweg 12",
        version: 1,
        updatedAt: "2026-02-01T00:00:00.000Z",
      },
    ])
    const shown = await run(["show", "lindenweg 12"])
    expect(shown.out).toContain("19 breaker(s), 2 RCD(s)")
    await expect(data(["show", "last"])).resolves.toMatchObject({
      site: { id: "site_seed" },
    })
    await expect(code(["show", "nope"])).resolves.toBe(3)
  })

  it("creates and removes sites, asking for --yes only in a terminal", async () => {
    const { data, code } = harness()
    const created = await data([
      "create",
      "Test flat",
      "--id",
      "site_test",
      "--no-panel",
    ])
    expect(created).toMatchObject({ id: "site_test", panels: [] })
    await expect(code(["remove", "site_test"], { tty: true })).resolves.toBe(1)
    await expect(code(["remove", "site_test"], { tty: false })).resolves.toBe(0)
    await expect(data(["list"])).resolves.toStrictEqual([])
  })
})

describe("fio apply", () => {
  const rename = '{"type":"site.rename","name":"Home"}'

  it("applies ops from an argument", async () => {
    const { data } = harness()
    await data(["seed"])
    await expect(data(["apply", "site_seed", rename])).resolves.toMatchObject({
      applied: 1,
      version: 2,
    })
    await expect(data(["show", "site_seed"])).resolves.toMatchObject({
      site: { name: "Home" },
    })
  })

  it("applies ops from stdin", async () => {
    const { data } = harness()
    await data(["seed"])
    const ops = [
      {
        type: "switch.update",
        panelId: "panel_main",
        switchId: "sw_f7",
        patch: { label: "Printer" },
      },
    ]
    const reply = await data(["apply", "site_seed", "-"], JSON.stringify(ops))
    expect(reply).toMatchObject({ applied: 1, version: 2 })
  })

  it("rejects ops that do not match opsSchema with exit 4", async () => {
    const { data, json } = harness()
    await data(["seed"])
    const reply = await json([
      "apply",
      "site_seed",
      '[{"type":"switch.update"}]',
    ])
    expect(reply.exitCode).toBe(4)
    expect(reply.error?.details).toContain(
      "0.panelId: Invalid input: expected string, received undefined"
    )
  })

  it("reports conflicts with exit 5 and dry runs without saving", async () => {
    const { data, json } = harness()
    await data(["seed"])
    const conflict = await json([
      "apply",
      "site_seed",
      '{"type":"floor.remove","floorId":"floor_nope"}',
    ])
    expect(conflict.exitCode).toBe(5)
    const dry = await data(["apply", "site_seed", rename, "--dry-run"])
    expect(dry).toMatchObject({
      dryRun: true,
      applied: 1,
      site: { name: "Home" },
    })
    await expect(data(["show", "site_seed"])).resolves.toMatchObject({
      site: { name: "Lindenweg 12" },
    })
  })

  it("ignores a repeated mutation id", async () => {
    const { data } = harness()
    await data(["seed"])
    await data(["apply", "site_seed", rename, "--mutation-id", "m1"])
    const again = await data([
      "apply",
      "site_seed",
      rename,
      "--mutation-id",
      "m1",
    ])
    expect(again).toMatchObject({ version: 2 })
  })
})
