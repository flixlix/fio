import { floorOf, insert, insertAt, roomOf, unlinkRoom } from "./op-helpers"
import { OpError } from "./op-types"
import type { OpHandlers } from "./op-types"

type SiteOpType =
  | "site.rename"
  | "electrician.set"
  | "floor.add"
  | "floor.rename"
  | "floor.remove"
  | "floor.move"
  | "room.add"
  | "room.rename"
  | "room.remove"
  | "room.move"

export const siteHandlers: OpHandlers<SiteOpType> = {
  "site.rename": (site, op) => {
    const name = op.name.trim()
    if (name !== "") site.name = name
  },
  "electrician.set": (site, op) => {
    const phone = op.phone.trim()
    if (phone === "") delete site.electricianPhone
    else site.electricianPhone = phone
  },
  "floor.add": (site, op) => {
    insert(site.floors, op.floor, op.index)
  },
  "floor.rename": (site, op) => {
    floorOf(site, op.floorId).name = op.name
  },
  "floor.remove": (site, op) => {
    const floor = floorOf(site, op.floorId)
    for (const room of floor.rooms) unlinkRoom(site, room.id)
    site.floors = site.floors.filter((f) => f.id !== op.floorId)
  },
  "floor.move": (site, op) => {
    const i = site.floors.findIndex((f) => f.id === op.floorId)
    if (i === -1) throw new OpError(`Floor ${op.floorId} not found`)
    const [floor] = site.floors.splice(i, 1)
    if (floor) insertAt(site.floors, floor, op.index)
  },
  "room.add": (site, op) => {
    insert(floorOf(site, op.floorId).rooms, op.room, op.index)
  },
  "room.rename": (site, op) => {
    roomOf(site, op.roomId).room.name = op.name
  },
  "room.remove": (site, op) => {
    const found = roomOf(site, op.roomId)
    found.floor.rooms.splice(found.index, 1)
    unlinkRoom(site, op.roomId)
  },
  "room.move": (site, op) => {
    const found = roomOf(site, op.roomId)
    const target = floorOf(site, op.floorId)
    found.floor.rooms.splice(found.index, 1)
    insertAt(target.rooms, found.room, op.index)
  },
}
