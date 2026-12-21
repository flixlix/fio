import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { PNG } from "pngjs"
import { describe, expect, it } from "vite-plus/test"

import { cropPair } from "./crop"
import type { Shot } from "./types"
import { judge } from "./verdict"
import type { Screen } from "./verdict"

const dir = mkdtempSync(path.join(tmpdir(), "fio-crop-"))
const width = 4
const height = 4000
const channels = 4

function page(name: string, changed: readonly [number, number] | null) {
  const image = new PNG({ width, height })
  image.data.fill(0)
  if (changed !== null) {
    const [from, to] = changed
    image.data.fill(255, from * width * channels, to * width * channels)
  }
  const file = path.join(dir, name)
  writeFileSync(file, PNG.sync.write(image))
  return file
}

function shot(file: string): Shot {
  return {
    id: "phone-light/viewer--long",
    flow: "viewer",
    screen: "long",
    variant: { viewport: "phone", theme: "light" },
    path: "/s/x",
    file,
    findings: {
      console: [],
      requests: [],
      overflow: [],
      layoutShift: 0,
      a11y: [],
      links: [],
    },
  }
}

function heights(screen: Screen) {
  const { before, after } = cropPair(screen)
  return [before, after].map((file) =>
    file === null ? 0 : PNG.sync.read(readFileSync(file)).height
  )
}

describe("crop", () => {
  it("cuts both sides to one screen around the change", () => {
    const before = { label: "b", url: "http://x", failures: [] }
    const result = judge(
      { ...before, label: "a", shots: [shot(page("after.png", [1000, 1010]))] },
      { ...before, shots: [shot(page("before.png", null))] },
      { diffDir: path.join(dir, "diff"), tolerance: 0 }
    )
    expect(result.changed.map((s) => s.diff?.rows)).toStrictEqual([
      { top: 1000, bottom: 1009 },
    ])
    expect(result.changed.map((s) => heights(s))).toStrictEqual([[1688, 1688]])
  })
})
