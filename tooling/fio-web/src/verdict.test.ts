import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { PNG } from "pngjs"
import { describe, expect, it } from "vite-plus/test"

import { evidence } from "./report"
import type { Findings, Shot, SideResult } from "./types"
import { judge } from "./verdict"

const dir = mkdtempSync(path.join(tmpdir(), "fio-web-"))
const clean: Findings = {
  console: [],
  requests: [],
  overflow: [],
  layoutShift: 0,
  a11y: [],
  links: [],
}

function png(name: string, shade: number) {
  const image = new PNG({ width: 4, height: 4 })
  image.data.fill(shade)
  const file = path.join(dir, name)
  writeFileSync(file, PNG.sync.write(image))
  return file
}

function striped(name: string, rows: number) {
  const image = new PNG({ width: 4, height: 4 })
  image.data.fill(0)
  image.data.fill(255, 0, rows * 4 * 4)
  const file = path.join(dir, name)
  writeFileSync(file, PNG.sync.write(image))
  return file
}

function shot(
  screen: string,
  file: string,
  findings: Partial<Findings> = {}
): Shot {
  return {
    id: `phone-light/viewer--${screen}`,
    flow: "viewer",
    screen,
    variant: { viewport: "phone", theme: "light" },
    path: `/s/x/${screen}`,
    file,
    findings: { ...clean, ...findings },
  }
}

function dark(s: Shot): Shot {
  return {
    ...s,
    id: s.id.replace("light", "dark"),
    variant: { viewport: "phone", theme: "dark" },
  }
}

function side(label: string, shots: Shot[]): SideResult {
  return { label, url: "http://x", shots, failures: [] }
}

const options = { diffDir: path.join(dir, "diff"), tolerance: 0 }
const range = { base: "main@1111111", head: "feat@2222222" }

describe("verdict", () => {
  it("accepts and shows only changed screens", () => {
    const before = side("before", [
      shot("a", png("a1.png", 0)),
      shot("b", png("b1.png", 0)),
    ])
    const after = side("after", [
      shot("a", png("a2.png", 0)),
      shot("b", png("b2.png", 255)),
    ])
    const result = judge(after, before, options)
    expect(result.verdict).toBe("Accept")
    expect(result.changed.map((s) => s.after.screen)).toStrictEqual(["b"])
    expect(evidence(result, range, (file) => path.basename(file))).toBe(
      [
        "**fio-web: Accept** · `main@1111111..feat@2222222`",
        "",
        "| | Before | After |",
        "| --- | --- | --- |",
        "| phone /s/x/b | ![](b1.png) | ![](b2.png) |",
        "",
        "console 0 · requests 0 · overflow 0 · layout shift 0 · a11y 0 · links 0 · 1 screens unchanged",
      ].join("\n")
    )
  })

  it("refuses new findings but not ones the base already had", () => {
    const before = side("before", [
      shot("a", png("c1.png", 0), { a11y: ["color-contrast (2)"] }),
    ])
    const after = side("after", [
      shot("a", png("c2.png", 0), {
        a11y: ["color-contrast (5)"],
        console: ["boom"],
        layoutShift: 0.3,
      }),
    ])
    const result = judge(after, before, options)
    expect(result.verdict).toBe("Refuse")
    expect(result.regressions.map((r) => r.kind)).toStrictEqual([
      "console",
      "layout shift",
    ])
  })

  it("refuses a flow that fails only on the working tree", () => {
    const after = {
      ...side("after", []),
      failures: [
        {
          flow: "setup",
          variant: { viewport: "phone", theme: "dark" },
          error: "timeout",
        },
      ],
    } as const
    const result = judge(
      { ...after, failures: [...after.failures] },
      side("before", []),
      options
    )
    expect(result.fresh.flows).toBe(1)
  })

  it("shows the biggest changes and collapses the rest", () => {
    const before = side("before", [
      shot("a", png("d1.png", 0)),
      shot("b", png("e1.png", 0)),
      shot("c", png("f1.png", 0)),
      dark(shot("c", png("g1.png", 0))),
    ])
    const after = side("after", [
      shot("a", striped("d2.png", 1)),
      shot("b", striped("e2.png", 2)),
      shot("c", striped("f2.png", 4)),
      dark(shot("c", striped("g2.png", 4))),
    ])
    const result = judge(after, before, options)
    expect(evidence(result, range, (file) => path.basename(file))).toBe(
      [
        "**fio-web: Accept** · `main@1111111..feat@2222222`",
        "",
        "| | Before | After |",
        "| --- | --- | --- |",
        "| phone /s/x/c | ![](f1.png) | ![](f2.png) |",
        "| phone /s/x/b | ![](e1.png) | ![](e2.png) |",
        "",
        "<details>",
        "<summary>2 more changed screens</summary>",
        "",
        "| | Before | After |",
        "| --- | --- | --- |",
        "| phone /s/x/a | ![](d1.png) | ![](d2.png) |",
        "| phone dark /s/x/c | ![](g1.png) | ![](g2.png) |",
        "",
        "</details>",
        "",
        "console 0 · requests 0 · overflow 0 · layout shift 0 · a11y 0 · links 0 · 0 screens unchanged",
      ].join("\n")
    )
  })
})
