import { roomIndex } from "./derive"
import type { RoomRef } from "./derive"
import { compareById, counted, eachOrCount, quoted } from "./describe-words"
import type { Floor, Site } from "./schema"

function describeFloors(before: Site, after: Site): string[] {
  const { added, removed, kept } = compareById<Floor>(
    before.floors,
    after.floors
  )
  return [
    ...added.map((floor) => `Added the floor ${quoted(floor.name)}`),
    ...removed.map((floor) => `Removed the floor ${quoted(floor.name)}`),
    ...kept
      .filter(({ from, to }) => from.name !== to.name)
      .map(
        ({ from, to }) =>
          `Renamed the floor ${quoted(from.name)} to ${quoted(to.name)}`
      ),
  ]
}

type FlatRoom = { id: string; ref: RoomRef }

function flatRooms(site: Site): FlatRoom[] {
  return [...roomIndex(site)].map(([id, ref]) => ({ id, ref }))
}

function describeRooms(before: Site, after: Site): string[] {
  const { added, removed, kept } = compareById(
    flatRooms(before),
    flatRooms(after)
  )
  return [
    ...eachOrCount(
      added,
      ({ ref }) => `Added the room ${quoted(ref.room.name)}`,
      (n) => `Added ${counted(n, "room")}`
    ),
    ...eachOrCount(
      removed,
      ({ ref }) => `Removed the room ${quoted(ref.room.name)}`,
      (n) => `Removed ${counted(n, "room")}`
    ),
    ...kept.flatMap(({ from, to }) => {
      const lines: string[] = []
      const { name } = to.ref.room
      if (from.ref.room.name !== name) {
        lines.push(
          `Renamed the room ${quoted(from.ref.room.name)} to ${quoted(name)}`
        )
      }
      if (from.ref.floor.id !== to.ref.floor.id) {
        lines.push(`Moved ${quoted(name)} to ${quoted(to.ref.floor.name)}`)
      }
      return lines
    }),
  ]
}

export function describePlaces(before: Site, after: Site): string[] {
  return [...describeFloors(before, after), ...describeRooms(before, after)]
}
