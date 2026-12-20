import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { describe, expect, it } from "vite-plus/test"

import { findFlows } from "./flows"
import { runSession } from "./session"

describe("fio-web smoke", () => {
  it(
    "builds the app and runs the home flow in Chromium",
    { timeout: 240_000 },
    async () => {
      const result = await runSession({
        flows: findFlows(["home"]),
        variants: [{ viewport: "phone", theme: "light" }],
        base: null,
        url: null,
        build: true,
        db: false,
        publish: false,
        tolerance: 0,
        out: mkdtempSync(path.join(tmpdir(), "fio-web-smoke-")),
      })
      expect(result.verdict.screens.map((s) => s.after.path)).toStrictEqual([
        "/",
      ])
      expect(result.verdict.verdict).toBe("Accept")
    }
  )
})
