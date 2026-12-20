import type {
  Cabinet,
  Floor,
  Module,
  Panel,
  Point,
  Port,
  Room,
  Site,
} from "./schema"

export type PlacedModule = {
  module: Module
  slot: number
  span: number
}

export type PanelRow = {
  row: number
  modules: PlacedModule[]
  usedUnits: number
  overflow: boolean
}

export function layoutPanel(panel: Panel): PanelRow[] {
  const rows: PanelRow[] = []
  for (let row = 1; row <= panel.rowCount; row++) {
    let slot = 1
    const placed: PlacedModule[] = []
    for (const m of panel.modules) {
      if (m.row !== row) continue
      placed.push({ module: m, slot, span: m.units })
      slot += m.units
    }
    rows.push({
      row,
      modules: placed,
      usedUnits: slot - 1,
      overflow: slot - 1 > panel.unitsPerRow,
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

export function modulesById(panel: Panel): Map<string, Module> {
  return new Map(panel.modules.map((m) => [m.id, m]))
}

export function breakersUnder(panel: Panel, rcdId: string): Module[] {
  return panel.modules.filter((m) => m.rcdId === rcdId)
}

export function findModuleByCode(panel: Panel, code: string): Module | null {
  const key = code.trim().toUpperCase()
  return panel.modules.find((m) => m.code.toUpperCase() === key) ?? null
}

export type PointRef = {
  point: Point
  module: Module
  panel: Panel
}

export type PortRef = {
  port: Port
  cabinet: Cabinet
}

export function listPoints(site: Site): PointRef[] {
  return site.panels.flatMap((panel) =>
    panel.modules.flatMap((module) =>
      module.points.map((point) => ({ point, module, panel }))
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
  points: number
  breakersWithPoints: number
  breakersWithRcd: number
  cabinets: number
  ports: number
  portsInUse: number
}

export function siteStats(site: Site): SiteStats {
  const modules = site.panels.flatMap((p) => p.modules)
  const breakers = modules.filter((m) => m.type === "breaker")
  return {
    floors: site.floors.length,
    rooms: site.floors.reduce((n, f) => n + f.rooms.length, 0),
    panels: site.panels.length,
    breakers: breakers.length,
    rcds: modules.filter((m) => m.type === "rcd").length,
    points: modules.reduce((n, m) => n + m.points.length, 0),
    breakersWithPoints: breakers.filter((m) => m.points.length > 0).length,
    breakersWithRcd: breakers.filter((m) => m.rcdId !== null).length,
    cabinets: site.cabinets.length,
    ports: site.cabinets.reduce((n, c) => n + c.portCount, 0),
    portsInUse: site.cabinets.reduce(
      (n, c) => n + c.ports.filter((p) => portInUse(p)).length,
      0
    ),
  }
}
