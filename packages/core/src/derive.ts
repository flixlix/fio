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

export interface PlacedModule {
  module: Module
  slot: number
  span: number
}

export interface PanelRow {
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

export interface RoomRef {
  room: Room
  floor: Floor
}

export function roomIndex(site: Site): Map<string, RoomRef> {
  const map = new Map<string, RoomRef>()
  for (const floor of site.floors)
    for (const room of floor.rooms) map.set(room.id, { room, floor })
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
  for (const ref of allRooms(site))
    if (ref.room.name.toLowerCase() === key) return ref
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

export interface PointRef {
  point: Point
  module: Module
  panel: Panel
}

export interface PortRef {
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

export type IssueLevel = "error" | "warning"

export interface Issue {
  level: IssueLevel
  code:
    | "duplicate-code"
    | "bad-rcd"
    | "missing-room"
    | "row-overflow"
    | "empty-breaker"
    | "unlabelled-breaker"
    | "port-out-of-range"
    | "duplicate-port"
    | "port-no-room"
    | "duplicate-id"
  message: string
  panelId?: string
  moduleId?: string
  cabinetId?: string
  port?: number
}

export function siteIssues(site: Site): Issue[] {
  const issues: Issue[] = []
  const rooms = roomIndex(site)
  const seen = new Set<string>()
  const checkId = (id: string, what: string) => {
    if (seen.has(id))
      issues.push({
        level: "error",
        code: "duplicate-id",
        message: `${what} has a duplicate id ${id}`,
      })
    seen.add(id)
  }
  for (const f of site.floors) {
    checkId(f.id, `Floor ${f.name}`)
    for (const r of f.rooms) checkId(r.id, `Room ${r.name}`)
  }
  for (const panel of site.panels) {
    checkId(panel.id, `Panel ${panel.name}`)
    const byId = modulesById(panel)
    const codes = new Map<string, number>()
    for (const m of panel.modules) {
      checkId(m.id, m.code)
      codes.set(
        m.code.toUpperCase(),
        (codes.get(m.code.toUpperCase()) ?? 0) + 1
      )
      if (m.rcdId) {
        const rcd = byId.get(m.rcdId)
        if (!rcd || rcd.type !== "rcd")
          issues.push({
            level: "error",
            code: "bad-rcd",
            message: `${m.code} points to an RCD that does not exist`,
            panelId: panel.id,
            moduleId: m.id,
          })
      }
      for (const p of m.points) {
        checkId(p.id, `${m.code} ${p.name}`)
        if (p.roomId && !rooms.has(p.roomId))
          issues.push({
            level: "error",
            code: "missing-room",
            message: `${m.code} · ${p.name} is in a room that no longer exists`,
            panelId: panel.id,
            moduleId: m.id,
          })
      }
      if (m.type === "breaker" && m.points.length === 0)
        issues.push({
          level: "warning",
          code: m.label ? "empty-breaker" : "unlabelled-breaker",
          message: m.label
            ? `${m.code} has no lights, sockets or appliances yet`
            : `${m.code} has no label and nothing attached`,
          panelId: panel.id,
          moduleId: m.id,
        })
    }
    for (const [code, count] of codes)
      if (count > 1)
        issues.push({
          level: "error",
          code: "duplicate-code",
          message: `${code} appears ${count} times in ${panel.name}`,
          panelId: panel.id,
        })
    for (const row of layoutPanel(panel))
      if (row.overflow)
        issues.push({
          level: "warning",
          code: "row-overflow",
          message: `Row ${row.row} of ${panel.name} uses ${row.usedUnits} of ${panel.unitsPerRow} units`,
          panelId: panel.id,
        })
  }
  for (const cabinet of site.cabinets) {
    checkId(cabinet.id, `Cabinet ${cabinet.name}`)
    const ns = new Set<number>()
    for (const port of cabinet.ports) {
      if (ns.has(port.n))
        issues.push({
          level: "error",
          code: "duplicate-port",
          message: `Port ${port.n} appears twice in ${cabinet.name}`,
          cabinetId: cabinet.id,
          port: port.n,
        })
      ns.add(port.n)
      if (port.n > cabinet.portCount)
        issues.push({
          level: "error",
          code: "port-out-of-range",
          message: `Port ${port.n} is beyond the ${cabinet.portCount} ports of ${cabinet.name}`,
          cabinetId: cabinet.id,
          port: port.n,
        })
      if (port.roomId && !rooms.has(port.roomId))
        issues.push({
          level: "error",
          code: "missing-room",
          message: `Port ${port.n} is in a room that no longer exists`,
          cabinetId: cabinet.id,
          port: port.n,
        })
      if (!port.roomId && (port.device || port.jack))
        issues.push({
          level: "warning",
          code: "port-no-room",
          message: `Port ${port.n} has no room`,
          cabinetId: cabinet.id,
          port: port.n,
        })
    }
  }
  return issues
}

export interface SiteStats {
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
    breakersWithRcd: breakers.filter((m) => m.rcdId).length,
    cabinets: site.cabinets.length,
    ports: site.cabinets.reduce((n, c) => n + c.portCount, 0),
    portsInUse: site.cabinets.reduce(
      (n, c) =>
        n + c.ports.filter((p) => p.roomId || p.device || p.jack).length,
      0
    ),
  }
}
