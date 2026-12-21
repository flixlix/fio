import { describe, expect, it } from "vite-plus/test"
import { exportSite, importSite } from "./io"
import { createSeedSite } from "./seed"

describe("io", () => {
  it("round-trips the fio export", () => {
    const site = createSeedSite()
    expect(importSite(exportSite(site))).toStrictEqual(site)
  })

  it("rejects garbage", () => {
    const empty = JSON.stringify({ format: "fio.site", site: {} })
    expect(() => importSite("nope")).toThrow("not valid JSON")
    expect(() => importSite(empty)).toThrow("not a valid fio site")
  })
})
