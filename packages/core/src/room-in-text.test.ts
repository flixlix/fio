import { describe, expect, it } from "vite-plus/test"

import { findRoomIn } from "./room-in-text"
import { createSeedSite } from "./seed"

describe(findRoomIn, () => {
  it.each([
    ["bathroom mirror light", "Bathroom"],
    ["TV in the living room", "Living room"],
    ["living ceiling light", "Living room"],
  ])("finds the room named in “%s”", (text, room) => {
    expect(findRoomIn(createSeedSite(), text)?.ref.room.name).toBe(room)
  })

  it("finds nothing when no room is named", () => {
    expect(findRoomIn(createSeedSite(), "dishwasher")).toBeNull()
  })
})
