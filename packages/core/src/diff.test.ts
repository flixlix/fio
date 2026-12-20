import { describe, expect, it } from "vite-plus/test"
import { newSite } from "./actions"
import { DiffError, diffSites, sameContent } from "./diff"
import { mutateSite, seeded } from "./diff-mutate"
import { opsSchema } from "./op-schema"
import { applyOps } from "./ops"
import { createSeedSite } from "./seed"
import { must } from "./testing"

const rounds = 300

describe("site diff", () => {
  it("returns no ops for an unchanged site", () => {
    const site = createSeedSite()
    expect(diffSites(site, structuredClone(site))).toStrictEqual([])
  })

  it("renames with a single op", () => {
    const site = createSeedSite()
    const renamed = { ...site, name: "Elsewhere" }
    expect(diffSites(site, renamed)).toStrictEqual([
      { type: "site.rename", name: "Elsewhere" },
    ])
  })

  it("edits one breaker with one module.update", () => {
    const site = createSeedSite()
    const after = structuredClone(site)
    const module = must(after.panels[0]?.modules[3])
    module.label = "Garden shed"
    expect(diffSites(site, after)).toStrictEqual([
      {
        type: "module.update",
        panelId: must(site.panels[0]).id,
        moduleId: module.id,
        patch: { label: "Garden shed" },
      },
    ])
  })

  it("rejects sites with different ids", () => {
    expect(() => diffSites(newSite("A"), newSite("B"))).toThrow(DiffError)
  })

  it("reproduces random edits with valid ops", () => {
    const random = seeded(1)
    let before = createSeedSite()
    const results: boolean[] = []
    for (let round = 0; round < rounds; round += 1) {
      const after = mutateSite(before, random, String(round))
      const ops = diffSites(before, after)
      results.push(sameContent(applyOps(before, opsSchema.parse(ops)), after))
      before = after
    }
    expect(results.filter((ok) => !ok)).toStrictEqual([])
  })
})
