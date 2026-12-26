import type { PanelReading } from "@workspace/photo"
import { describe, expect, it } from "vite-plus/test"

import { expectedSchema, scoreReading } from "./score"

const place = { left: 0, right: 1 }

const reading: PanelReading = {
  slotsPerRow: 12,
  rows: [
    {
      ...place,
      top: 0,
      bottom: 1,
      switches: [
        {
          ...place,
          slots: 2,
          gap: 0,
          type: "rcd",
          rating: "",
          label: "Kitchen",
          unsure: [],
        },
        {
          ...place,
          slots: 1,
          gap: 1,
          type: "breaker",
          rating: "B16",
          label: "Hal",
          unsure: ["width"],
        },
      ],
    },
  ],
}

const expected = expectedSchema.parse({
  slotsPerRow: 12,
  rows: [
    [
      { slots: 2, type: "rcd", label: "kitchen " },
      { slots: 1, gap: 1, label: "Hall", rating: "B16" },
      { slots: 1 },
    ],
  ],
})

describe("scoring a reading", () => {
  it("counts each kind of mistake on its own", () => {
    expect(Object.fromEntries(scoreReading(expected, reading))).toStrictEqual({
      rows: { right: 1, of: 1 },
      "slots per row": { right: 1, of: 1 },
      "switches in a row": { right: 0, of: 1 },
      widths: { right: 2, of: 3 },
      gaps: { right: 2, of: 3 },
      types: { right: 2, of: 3 },
      ratings: { right: 1, of: 1 },
      labels: { right: 1, of: 2 },
      "wrong labels": { right: 1, of: 3 },
      "wrong and not marked": { right: 2, of: 3 },
    })
  })
})
