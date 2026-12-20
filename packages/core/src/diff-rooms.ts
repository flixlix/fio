import type { DiffContext } from "./diff-context"
import { changed, emit, idSet, isEmpty } from "./diff-context"
import { findRoom } from "./op-helpers"
import type { Floor } from "./schema"

function removeRooms(context: DiffContext, target: readonly Floor[]) {
  const keep = idSet(target.flatMap((floor) => floor.rooms))
  const doomed = context.work.floors
    .flatMap((floor) => floor.rooms)
    .filter((room) => !keep.has(room.id))
  for (const room of doomed) {
    emit(context, { type: "room.remove", roomId: room.id })
  }
}

function placeFloors(context: DiffContext, target: readonly Floor[]) {
  for (const [index, floor] of target.entries()) {
    const at = context.work.floors.findIndex((f) => f.id === floor.id)
    if (at === -1) {
      emit(context, {
        type: "floor.add",
        floor: { ...floor, rooms: [] },
        index,
      })
    } else if (at !== index) {
      emit(context, { type: "floor.move", floorId: floor.id, index })
    }
    const current = context.work.floors[index]
    if (current && current.name !== floor.name) {
      emit(context, {
        type: "floor.rename",
        floorId: floor.id,
        name: floor.name,
      })
    }
  }
}

function placeRooms(context: DiffContext, floor: Floor) {
  for (const [index, room] of floor.rooms.entries()) {
    const found = findRoom(context.work, room.id)
    if (!found) {
      emit(context, { type: "room.add", floorId: floor.id, room, index })
      continue
    }
    if (found.floor.id !== floor.id || found.index !== index) {
      emit(context, {
        type: "room.move",
        roomId: room.id,
        floorId: floor.id,
        index,
      })
    }
    if (!isEmpty(changed(found.room, room, ["name"]))) {
      emit(context, { type: "room.rename", roomId: room.id, name: room.name })
    }
  }
}

export function diffFloors(context: DiffContext, target: readonly Floor[]) {
  removeRooms(context, target)
  placeFloors(context, target)
  for (const floor of target) placeRooms(context, floor)
  const keep = idSet(target)
  const doomed = context.work.floors.filter((floor) => !keep.has(floor.id))
  for (const floor of doomed) {
    emit(context, { type: "floor.remove", floorId: floor.id })
  }
}
