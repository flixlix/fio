import { describe, expect, it } from "vite-plus/test"

import { newPanel, newSite, newSwitch, newThing } from "./actions"
import { buildSiteIndex } from "./site-index"
import { nextUnmapped } from "./unmapped"

function panelOf(...labels: string[]) {
  const site = newSite("Home", { panel: false })
  const switches = labels.map((label, i) =>
    newSwitch(`F${i + 1}`, 1, {
      label: label === "lamp" ? "" : label,
      things: label === "lamp" ? [newThing("Lamp", "light", null)] : [],
    })
  )
  site.panels = [{ ...newPanel(), switches }]
  const [panel] = buildSiteIndex(site).panels
  return panel
}

function nextCode(from: number, ...labels: string[]) {
  const panel = panelOf(...labels)
  const sw = panel?.switches[from]
  return panel && sw ? (nextUnmapped(panel, sw)?.code ?? "") : "no panel"
}

describe(nextUnmapped, () => {
  it("picks the next switch to the right with nothing on it", () => {
    expect(nextCode(0, "", "lamp", "")).toBe("F3")
  })

  it("starts over from the left at the end", () => {
    expect(nextCode(2, "", "lamp", "lamp")).toBe("F1")
  })

  it("goes on to an RCD before an earlier gap", () => {
    const panel = panelOf("", "lamp", "")
    const [, from, rcd] = panel?.switches ?? []
    if (!panel || !from || !rcd) throw new Error("no panel")
    rcd.type = "rcd"
    expect(nextUnmapped(panel, from)?.code).toBe("F3")
  })

  it("skips spares and switches with a name", () => {
    expect(nextCode(0, "", "Spare", "Kitchen")).toBe("")
  })
})
