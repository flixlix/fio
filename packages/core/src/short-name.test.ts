import { describe, expect, it } from "vite-plus/test"

import cases from "./short-name-cases.json" with { type: "json" }
import { shortThingName, thingsByRoom, whereAndWhat } from "./short-name"
import type { ThingView } from "./site-types"

function thing(name: string, room: string): ThingView {
  const roomId = room === "" ? null : `room_${room}`
  return { id: `${room}/${name}`, name, room, roomId, kind: "light" }
}

const bedroom = [
  thing("Nora Bedroom Ceiling Light", "Nora Bedroom"),
  thing("Nora Bedroom Roller Shutters", "Nora Bedroom"),
]

describe(shortThingName, () => {
  it.each(cases)("calls “$name” in “$room” “$short”", (example) => {
    expect(shortThingName(example.name, example.room)).toBe(example.short)
  })
})

describe(thingsByRoom, () => {
  it("lists each room once, with things in no room last", () => {
    const groups = thingsByRoom([
      thing("Doorbell", ""),
      ...bedroom,
      thing("Hall lamp", "Hall"),
    ])
    expect(groups).toMatchObject([
      {
        room: "Nora Bedroom",
        things: [{ name: "Ceiling Light" }, { name: "Roller Shutters" }],
      },
      { room: "Hall", things: [{ name: "Lamp" }] },
      { room: "", things: [{ name: "Doorbell" }] },
    ])
  })

  it("keeps the full names when two would read the same", () => {
    const [group] = thingsByRoom([
      thing("Hall lamp", "Hall"),
      thing("Lamp hall", "Hall"),
    ])
    expect(group?.things.map((t) => t.name)).toStrictEqual([
      "Hall lamp",
      "Lamp hall",
    ])
  })
})

describe(whereAndWhat, () => {
  it("says the room and the short names for one room", () => {
    expect(whereAndWhat(bedroom)).toStrictEqual({
      where: "Nora Bedroom",
      what: "Ceiling Light and Roller Shutters",
    })
  })

  it("says only the rooms when there are several", () => {
    expect(
      whereAndWhat([...bedroom, thing("Hall lamp", "Hall")])
    ).toStrictEqual({ where: "Nora Bedroom and Hall", what: "" })
  })

  it("keeps things in no room next to the rooms", () => {
    expect(
      whereAndWhat([thing("Hall lamp", "Hall"), thing("Doorbell", "")])
    ).toStrictEqual({ where: "Hall", what: "Doorbell" })
  })
})
