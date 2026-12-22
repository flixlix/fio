import { describe, expect, it } from "vite-plus/test"

import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"
import { siteText } from "./site-text"

describe("a site as text", () => {
  it("lists every breaker under its RCD", () => {
    const text = siteText(buildSiteIndex(createSeedSite()))
    expect(text).toContain("Behind FI1\nF1: ")
    expect(text).toContain("\nF2: Dishwasher (Kitchen)\n")
  })
})
