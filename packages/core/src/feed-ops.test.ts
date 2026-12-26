import { describe, expect, it } from "vite-plus/test"

import { newPanel, newSite, newSwitch } from "./actions"
import { applyOps } from "./ops"
import { fedInWords, feedOps } from "./feed-ops"
import { feedLinks } from "./feeds"

const a1 = newSwitch("A1", 1, { type: "main" })
const a2 = newSwitch("A2", 1, { rcdId: a1.id, label: "Garage" })
const a3 = newSwitch("A3", 1, { rcdId: a2.id })
const b1 = newSwitch("B1", 1, { type: "other" })
const site = {
  ...newSite("Home"),
  panels: [
    { ...newPanel("Main"), switches: [a1, a2, a3] },
    { ...newPanel("Shed"), switches: [b1] },
  ],
}

function linksAfter(feederId: string | null, ids: string[]) {
  const next = applyOps(site, feedOps(site, feederId, ids))
  return Object.fromEntries(feedLinks(next))
}

describe("connecting switches", () => {
  it("connects switches of any type and panel at once", () => {
    expect(linksAfter(a3.id, [b1.id])).toStrictEqual({
      [a2.id]: a1.id,
      [a3.id]: a2.id,
      [b1.id]: a3.id,
    })
  })

  it("moves the feeder up first when it was fed by what it now feeds", () => {
    expect(linksAfter(a3.id, [a2.id])).toStrictEqual({
      [a3.id]: a1.id,
      [a2.id]: a3.id,
    })
    expect(linksAfter(a3.id, [a1.id, a2.id])).toStrictEqual({
      [a1.id]: a3.id,
      [a2.id]: a3.id,
    })
  })

  it("takes a switch off its feeder", () => {
    expect(linksAfter(null, [a3.id])).toStrictEqual({ [a2.id]: a1.id })
  })

  it("changes nothing when the switches are already connected", () => {
    expect(feedOps(site, a2.id, [a3.id, a2.id])).toStrictEqual([])
  })
})

describe("saying what changed", () => {
  it("names one switch and counts through several", () => {
    expect(fedInWords(a2, [a3])).toBe("A3 is now fed by A2 Garage")
    expect(fedInWords(a1, [a2, a3])).toBe("A2 and A3 are now fed by A1")
    expect(fedInWords(null, [a2])).toBe("A2 Garage is now fed by nothing")
  })
})
