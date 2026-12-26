import { describe, expect, it } from "vite-plus/test"

import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"
import { must } from "./testing"
import { fedText, siteText } from "./site-text"

describe("a site as text", () => {
  it("lists every breaker under the switch that feeds it", () => {
    const text = siteText(buildSiteIndex(createSeedSite()))
    expect(text).toContain("Goes off with FI1\nF1: ")
    expect(text).toContain("\nF2: Dishwasher (Kitchen)\n")
  })

  it("lists only what one switch feeds", () => {
    const index = buildSiteIndex(createSeedSite())
    const fi2 = index.panels[0]?.switches.find((sw) => sw.code === "FI2")
    const text = fedText(must(fi2))
    expect(text).toMatch(/^Goes off with FI2\nF8: /u)
    expect(text).not.toContain("F2:")
  })
})
