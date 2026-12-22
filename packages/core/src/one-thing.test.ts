import { describe, expect, it } from "vite-plus/test"
import { newThing } from "./actions"
import { siteWithOneThing } from "./one-thing"
import { positionSentence } from "./position"
import { siteSchema } from "./schema"
import { buildSiteIndex } from "./site-index"
import { must } from "./testing"

const heater = newThing("Water heater", "appliance")

function whereIs(place: { rowCount: number; row: number; nth: number }) {
  const [panel] = buildSiteIndex(siteWithOneThing(place, heater)).panels
  const sw = must(must(panel).switches.find((s) => s.things.length > 0))
  return positionSentence(must(panel), sw, 1)
}

describe("a home with one thing", () => {
  it("is a valid home", () => {
    const site = siteWithOneThing({ rowCount: 3, row: 2, nth: 4 }, heater)
    expect(siteSchema.parse(site)).toStrictEqual(site)
  })

  it("does not call the first switch the only one", () => {
    expect(whereIs({ rowCount: 1, row: 1, nth: 1 })).toBe("Far left.")
  })

  it("says the place the way it was counted, also far to the right", () => {
    expect(whereIs({ rowCount: 3, row: 2, nth: 4 })).toBe(
      "Middle row, 4th from the left."
    )
    expect(whereIs({ rowCount: 1, row: 1, nth: 12 })).toBe(
      "12th from the left."
    )
  })
})
