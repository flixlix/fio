import type {
  Cabinet,
  Floor,
  Panel,
  Port,
  Room,
  Site,
  Switch,
  Thing,
} from "./schema"

export type PlacedSwitch = {
  sw: Switch
  slot: number
  span: number
}

export type PanelRow = {
  row: number
  switches: PlacedSwitch[]
  usedSlots: number
  overflow: boolean
}

export function layoutPanel(panel: Panel): PanelRow[] {
  const rows: PanelRow[] = []
  for (let row = 1; row <= panel.rowCount; row++) {
    let slot = 1
    const placed: PlacedSwitch[] = []
    for (const m of panel.switches) {
      if (m.row !== row) continue
      placed.push({ sw: m, slot, span: m.slots })
      slot += m.slots
    }
    rows.push({
      row,
      switches: placed,
      usedSlots: slot - 1,
      overflow: slot - 1 > panel.slotsPerRow,
    })
  }
  return rows
}

export type RoomRef = {
  room: Room
  floor: Floor
}

export function roomIndex(site: Site): Map<string, RoomRef> {
  const map = new Map<string, RoomRef>()
  for (const floor of site.floors) {
    for (const room of floor.rooms) map.set(room.id, { room, floor })
  }
  return map
}

export function allRooms(site: Site): RoomRef[] {
  return site.floors.flatMap((floor) =>
    floor.rooms.map((room) => ({ room, floor }))
  )
}

export function findRoomByName(site: Site, name: string): RoomRef | null {
  const key = name.trim().toLowerCase()
  if (!key) return null
  for (const ref of allRooms(site)) {
    if (ref.room.name.toLowerCase() === key) return ref
  }
  return null
}

export function switchesById(panel: Panel): Map<string, Switch> {
  return new Map(panel.switches.map((m) => [m.id, m]))
}

export function canSitBehindRcd(sw: Pick<Switch, "type">): boolean {
  return sw.type === "breaker" || sw.type === "other"
}

export function breakersUnder(panel: Panel, rcdId: string): Switch[] {
  return panel.switches.filter((m) => m.rcdId === rcdId)
}

export function findSwitchByCode(panel: Panel, code: string): Switch | null {
  const key = code.trim().toUpperCase()
  return panel.switches.find((m) => m.code.toUpperCase() === key) ?? null
}

export type ThingRef = {
  thing: Thing
  sw: Switch
  panel: Panel
}

export type PortRef = {
  port: Port
  cabinet: Cabinet
}

export function listThings(site: Site): ThingRef[] {
  return site.panels.flatMap((panel) =>
    panel.switches.flatMap((sw) =>
      sw.things.map((thing) => ({ thing, sw, panel }))
    )
  )
}

export function listPorts(site: Site): PortRef[] {
  return site.cabinets.flatMap((cabinet) =>
    cabinet.ports.map((port) => ({ port, cabinet }))
  )
}

export function portInUse(port: Port): boolean {
  return port.roomId !== null || port.device !== "" || port.jack !== ""
}

export type SiteStats = {
  floors: number
  rooms: number
  panels: number
  breakers: number
  rcds: number
  things: number
  breakersWithThings: number
  breakersWithRcd: number
  cabinets: number
  ports: number
  portsInUse: number
}

export function siteStats(site: Site): SiteStats {
  const switches = site.panels.flatMap((p) => p.switches)
  const breakers = switches.filter((m) => m.type === "breaker")
  return {
    floors: site.floors.length,
    rooms: site.floors.reduce((n, f) => n + f.rooms.length, 0),
    panels: site.panels.length,
    breakers: breakers.length,
    rcds: switches.filter((m) => m.type === "rcd").length,
    things: switches.reduce((n, m) => n + m.things.length, 0),
    breakersWithThings: breakers.filter((m) => m.things.length > 0).length,
    breakersWithRcd: breakers.filter((m) => m.rcdId !== null).length,
    cabinets: site.cabinets.length,
    ports: site.cabinets.reduce((n, c) => n + c.portCount, 0),
    portsInUse: site.cabinets.reduce(
      (n, c) => n + c.ports.filter((p) => portInUse(p)).length,
      0
    ),
  }
}
