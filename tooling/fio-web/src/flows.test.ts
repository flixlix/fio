import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { describe, expect, it } from "vite-plus/test"

import { flows } from "./flows"
import { runSession } from "./session"

describe("fio-web flows", () => {
  it(
    "builds the app and passes every flow in Chromium with a database",
    { timeout: 600_000 },
    async () => {
      const result = await runSession({
        flows,
        variants: [{ viewport: "phone", theme: "light" }],
        base: null,
        url: null,
        build: true,
        db: true,
        publish: false,
        tolerance: 0,
        out: mkdtempSync(path.join(tmpdir(), "fio-web-flows-")),
      })
      const failed = result.verdict.regressions
        .filter((r) => r.kind === "flow")
        .map((r) => `${r.id}: ${r.detail}`)
      expect(failed).toStrictEqual([])
      const ran = new Set(result.verdict.screens.map((s) => s.after.flow))
      expect([...ran].toSorted()).toStrictEqual(
        flows.map((f) => f.name).toSorted()
      )
    }
  )
})
