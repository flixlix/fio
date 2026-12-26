import { describe, expect, it } from "vite-plus/test"
import { newPanel, newSwitch } from "./actions"
import { applyOps } from "./ops"
import {
  letterChoices,
  letterFor,
  letterOnCodes,
  letterOps,
} from "./panel-letter"
import { createSeedSite } from "./seed"

function panelWith(...codes: string[]) {
  return {
    ...newPanel("Top floor"),
    switches: codes.map((code) => newSwitch(code, 1, { type: "breaker" })),
  }
}

describe(letterOnCodes, () => {
  it("reads the letter most codes start with", () => {
    expect(letterOnCodes(panelWith("Q1", "F1", "F2"))).toBe("F")
    expect(letterOnCodes(panelWith("Main"))).toBeNull()
  })
})

describe(letterFor, () => {
  it("gives a new panel the first letter no other panel uses", () => {
    const top = panelWith("B1", "B2")
    const next = newPanel("Garage")
    expect(letterFor([top, next], next)).toBe("A")
    const main = panelWith("A1")
    expect(letterFor([main, top, next], next)).toBe("C")
  })
})

describe(letterChoices, () => {
  it("offers the panel's own letter and the free ones", () => {
    const top = panelWith("A1", "A2", "Q1")
    const choices = letterChoices([top, panelWith("B1")], top)
    expect(choices.slice(0, 3)).toStrictEqual(["A", "C", "D"])
    expect(choices).not.toContain("Q")
  })
})

describe(letterOps, () => {
  it("changes every code with the letter and keeps the numbers", () => {
    const panel = panelWith("A1", "Q1", "A3")
    const site = { ...createSeedSite(), panels: [panel] }
    const next = applyOps(site, letterOps(panel, "B"))
    const codes = next.panels[0]?.switches.map((sw) => sw.code)
    expect(codes).toStrictEqual(["B1", "Q1", "B3"])
    expect(letterOps(panel, "A")).toStrictEqual([])
  })
})
