import { describe, expect, it } from "vite-plus/test"

import { newPanel, newSite, newSwitch } from "./actions"
import {
  capitalizeLabels,
  isLabelChanged,
  labelOps,
  labelsToTranslate,
  translateLabels,
} from "./label-edits"
import type { LabelEdits } from "./label-edits"
import { applyOps } from "./ops"

function homeWith(...labels: string[]) {
  const site = newSite("Home", { panel: false })
  const switches = labels.map((label, i) => {
    const sw = newSwitch(`F${i + 1}`, 1, { label })
    sw.id = `s${i + 1}`
    return sw
  })
  site.panels = [{ ...newPanel(), switches }]
  return site
}

function savedLabels(site: ReturnType<typeof homeWith>, edits: LabelEdits) {
  return applyOps(site, labelOps(site, edits)).panels.flatMap((panel) =>
    panel.switches.map((sw) => sw.label)
  )
}

describe("label edits", () => {
  it("saves only the labels that changed, tidied to one line", () => {
    const site = homeWith("sala", "cozinha", "")
    const edits = { s1: "sala ", s2: "  Kitchen\n sockets ", s3: "" }
    expect(labelOps(site, edits)).toHaveLength(1)
    expect(savedLabels(site, edits)).toStrictEqual([
      "sala",
      "Kitchen sockets",
      "",
    ])
  })

  it("can empty a label", () => {
    const site = homeWith("sala")
    expect(isLabelChanged({ s1: " " }, { id: "s1", label: "sala" })).toBe(true)
    expect(savedLabels(site, { s1: " " })).toStrictEqual([""])
  })

  it("capitalizes the first letter and leaves the rest", () => {
    const site = homeWith(
      "iluminação sala Azul",
      "W.C's",
      "água quente",
      "2nd floor",
      ""
    )
    const edits = capitalizeLabels(site, {})
    expect(labelOps(site, edits)).toHaveLength(2)
    expect(savedLabels(site, edits)).toStrictEqual([
      "Iluminação sala Azul",
      "W.C's",
      "Água quente",
      "2nd floor",
      "",
    ])
  })

  it("translates what is typed now, once each, and leaves fio's own words", () => {
    const site = homeWith("Reserva", "sótão", "Reserva", "Nothing found", "")
    const edits = { s2: "Tomadas sótão" }
    expect(labelsToTranslate(site, edits)).toStrictEqual([
      "Reserva",
      "Tomadas sótão",
    ])
    const translated = translateLabels(
      site,
      edits,
      new Map([
        ["Reserva", "Spare"],
        ["Tomadas sótão", "Attic sockets"],
        ["Nothing found", "No"],
      ])
    )
    expect(savedLabels(site, translated)).toStrictEqual([
      "Spare",
      "Attic sockets",
      "Spare",
      "Nothing found",
      "",
    ])
  })
})
