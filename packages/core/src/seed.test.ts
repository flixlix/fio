import { describe, expect, it } from "vite-plus/test"
import { layoutPanel, siteStats } from "./derive"
import { siteIssues } from "./issues"
import { siteSchema } from "./schema"
import { createSeedSite } from "./seed"
import { must } from "./testing"

describe("seed", () => {
  it("is valid and realistic", () => {
    const site = createSeedSite()
    const stats = siteStats(site)
    expect(siteSchema.parse(site)).toStrictEqual(site)
    expect(stats.breakers).toBeGreaterThanOrEqual(18)
    expect(stats.rcds).toBe(2)
    expect(stats.portsInUse).toBe(14)
  })

  it("has no errors and no overfull rows", () => {
    const issues = siteIssues(createSeedSite())
    expect(issues.filter((i) => i.level === "error")).toStrictEqual([])
    expect(issues.filter((i) => i.code === "row-overflow")).toStrictEqual([])
  })

  it("lays out rows by slots", () => {
    const rows = layoutPanel(must(createSeedSite().panels[0]))
    expect(rows).toHaveLength(3)
    expect(rows[0]?.switches.map((m) => m.slot)).toStrictEqual([
      1, 4, 5, 7, 8, 9, 12,
    ])
  })
})
