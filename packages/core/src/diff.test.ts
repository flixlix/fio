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

  it("sets and clears the electrician's number with one op each", () => {
    const site = createSeedSite()
    const saved = { ...site, electricianPhone: "+49 30 1234" }
    expect(diffSites(site, saved)).toStrictEqual([
      { type: "electrician.set", phone: "+49 30 1234" },
    ])
    expect(diffSites(saved, site)).toStrictEqual([
      { type: "electrician.set", phone: "" },
    ])
  })

  it("edits one breaker with one sw.update", () => {
    const site = createSeedSite()
    const after = structuredClone(site)
    const sw = must(after.panels[0]?.switches[3])
    sw.label = "Garden shed"
    expect(diffSites(site, after)).toStrictEqual([
      {
        type: "switch.update",
        panelId: must(site.panels[0]).id,
        switchId: sw.id,
        patch: { label: "Garden shed" },
      },
    ])
  })

  it("rejects sites with different ids", () => {
    expect(() => diffSites(newSite("A"), newSite("B"))).toThrow(DiffError)
  })

  it("reproduces random edits with valid ops", { timeout: 30_000 }, () => {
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
