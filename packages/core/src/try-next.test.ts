import { describe, expect, it } from "vite-plus/test"

import { switchesToTry } from "./try-next"
import { createSeedSite } from "./seed"
import { buildSiteIndex } from "./site-index"
import { protectsRange } from "./site-search"
import { must } from "./testing"

const panel = must(buildSiteIndex(createSeedSite()).panels[0])
const find = (code: string) => must(panel.switches.find((m) => m.code === code))

describe("what to try next", () => {
  it("offers the nearest breakers in the same room first", () => {
    const f2 = find("F2")
    const codes = switchesToTry(panel, f2, f2.things).map((m) => m.code)
    expect(codes.slice(0, 2)).toStrictEqual(["F1", "F3"])
  })

  it("says which breakers sit behind an RCD in as few words as possible", () => {
    expect(protectsRange(find("FI1"), panel)).toBe("F1 to F7")
  })
})
