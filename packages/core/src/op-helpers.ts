import { OpError } from "./op-types"
import type { Floor, Panel, Room, Site, Switch } from "./schema"

export function must<T>(value: T | null | undefined, what: string): T {
  const found = value ?? null
  if (found === null) throw new OpError(`${what} not found`)
  return found
}

function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(length, Math.round(index)))
}

export function insert<T>(list: T[], item: T, index?: number) {
  const at =
    typeof index === "number" ? clampIndex(index, list.length) : list.length
  list.splice(at, 0, item)
}

export function insertAt<T>(list: T[], item: T, index: number) {
  list.splice(clampIndex(index, list.length), 0, item)
}

export type FoundRoom = { floor: Floor; index: number; room: Room }

export function findRoom(site: Site, roomId: string): FoundRoom | null {
  for (const floor of site.floors) {
    const index = floor.rooms.findIndex((r) => r.id === roomId)
    const room = floor.rooms[index]
    if (room) return { floor, index, room }
  }
  return null
}

export function floorOf(site: Site, floorId: string): Floor {
  return must(
    site.floors.find((f) => f.id === floorId),
    `Floor ${floorId}`
  )
}

export function roomOf(site: Site, roomId: string): FoundRoom {
  return must(findRoom(site, roomId), `Room ${roomId}`)
}

export function panelOf(site: Site, panelId: string): Panel {
  return must(
    site.panels.find((p) => p.id === panelId),
    `Panel ${panelId}`
  )
}

export function switchOf(panel: Panel, switchId: string): Switch {
  return must(
    panel.switches.find((m) => m.id === switchId),
    `Switch ${switchId}`
  )
}

export function requireRcd(panel: Panel, rcdId: string | null | undefined) {
  if (typeof rcdId !== "string" || rcdId === "") return
  const rcd = switchOf(panel, rcdId)
  if (rcd.type !== "rcd") throw new OpError(`${rcd.code} is not an RCD`)
}

export function checkRoomRef(site: Site, roomId: string | null | undefined) {
  if (typeof roomId === "string" && roomId !== "") roomOf(site, roomId)
}

export function sortSwitches(panel: Panel) {
  const order = new Map(panel.switches.map((m, i) => [m.id, i]))
  panel.switches = panel.switches.toSorted(
    (a, b) => a.row - b.row || (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)
  )
}

function clearRoom(item: { roomId: string | null }, roomId: string) {
  if (item.roomId === roomId) item.roomId = null
}

export function unlinkRoom(site: Site, roomId: string) {
  for (const panel of site.panels) {
    clearRoom(panel, roomId)
    for (const p of panel.switches.flatMap((m) => m.things)) {
      clearRoom(p, roomId)
    }
  }
  for (const cabinet of site.cabinets) {
    clearRoom(cabinet, roomId)
    for (const p of cabinet.ports) clearRoom(p, roomId)
  }
}
