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

export type ModulePatch = Partial<
  Pick<Module, "code" | "type" | "rating" | "label" | "units" | "rcdId">
>
export type PanelPatch = Partial<
  Pick<Panel, "name" | "roomId" | "rowCount" | "unitsPerRow">
>
export type CabinetPatch = Partial<
  Pick<Cabinet, "name" | "roomId" | "portCount">
>
export type PointPatch = Partial<Pick<Point, "name" | "kind" | "roomId">>
export type PortPatch = Partial<Omit<Port, "n">>

export type Op =
  | { type: "site.rename"; name: string }
  | { type: "floor.add"; floor: Floor; index?: number }
  | { type: "floor.rename"; floorId: string; name: string }
  | { type: "floor.remove"; floorId: string }
  | { type: "floor.move"; floorId: string; index: number }
  | { type: "room.add"; floorId: string; room: Room; index?: number }
  | { type: "room.rename"; roomId: string; name: string }
  | { type: "room.remove"; roomId: string }
  | { type: "room.move"; roomId: string; floorId: string; index: number }
  | { type: "panel.add"; panel: Panel; index?: number }
  | { type: "panel.update"; panelId: string; patch: PanelPatch }
  | { type: "panel.remove"; panelId: string }
  | {
      type: "module.add"
      panelId: string
      modules: Module[]
      afterId?: string | null
    }
  | {
      type: "module.update"
      panelId: string
      moduleId: string
      patch: ModulePatch
    }
  | { type: "module.remove"; panelId: string; moduleIds: string[] }
  | {
      type: "module.move"
      panelId: string
      moduleId: string
      row: number
      index: number
    }
  | {
      type: "rcd.assign"
      panelId: string
      rcdId: string | null
      moduleIds: string[]
    }
  | {
      type: "point.add"
      panelId: string
      moduleId: string
      points: Point[]
    }
  | {
      type: "point.update"
      panelId: string
      moduleId: string
      pointId: string
      patch: PointPatch
    }
  | { type: "point.remove"; panelId: string; moduleId: string; pointId: string }
  | {
      type: "point.move"
      panelId: string
      pointId: string
      toModuleId: string
      index: number
    }
  | { type: "cabinet.add"; cabinet: Cabinet; index?: number }
  | { type: "cabinet.update"; cabinetId: string; patch: CabinetPatch }
  | { type: "cabinet.remove"; cabinetId: string }
  | { type: "port.set"; cabinetId: string; n: number; patch: PortPatch }
  | { type: "port.clear"; cabinetId: string; ns: number[] }

export class OpError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "OpError"
  }
}

function must<T>(value: T | undefined | null, what: string): T {
  if (value === undefined || value === null)
    throw new OpError(`${what} not found`)
  return value
}

function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(length, Math.round(index)))
}

function insert<T>(list: T[], item: T, index?: number) {
  list.splice(
    index === undefined ? list.length : clampIndex(index, list.length),
    0,
    item
  )
}

function findRoom(site: Site, roomId: string) {
  for (const floor of site.floors) {
    const index = floor.rooms.findIndex((r) => r.id === roomId)
    const room = floor.rooms[index]
    if (room) return { floor, index, room }
  }
  return null
}

function panelOf(site: Site, panelId: string) {
  return must(
    site.panels.find((p) => p.id === panelId),
    `Panel ${panelId}`
  )
}

function cabinetOf(site: Site, cabinetId: string) {
  return must(
    site.cabinets.find((c) => c.id === cabinetId),
    `Cabinet ${cabinetId}`
  )
}

function moduleOf(panel: Panel, moduleId: string) {
  return must(
    panel.modules.find((m) => m.id === moduleId),
    `Module ${moduleId}`
  )
}

export function sortModules(panel: Panel) {
  const order = new Map(panel.modules.map((m, i) => [m.id, i]))
  panel.modules.sort(
    (a, b) => a.row - b.row || (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)
  )
}

function checkRoomRef(site: Site, roomId: string | null | undefined) {
  if (roomId) must(findRoom(site, roomId), `Room ${roomId}`)
}

function apply(site: Site, op: Op) {
  switch (op.type) {
    case "site.rename":
      site.name = op.name.trim() || site.name
      return
    case "floor.add":
      insert(site.floors, op.floor, op.index)
      return
    case "floor.rename":
      must(
        site.floors.find((f) => f.id === op.floorId),
        `Floor ${op.floorId}`
      ).name = op.name
      return
    case "floor.remove": {
      const floor = must(
        site.floors.find((f) => f.id === op.floorId),
        `Floor ${op.floorId}`
      )
      for (const room of floor.rooms) unlinkRoom(site, room.id)
      site.floors = site.floors.filter((f) => f.id !== op.floorId)
      return
    }
    case "floor.move": {
      const i = site.floors.findIndex((f) => f.id === op.floorId)
      if (i < 0) throw new OpError(`Floor ${op.floorId} not found`)
      const [floor] = site.floors.splice(i, 1)
      if (floor) insert(site.floors, floor, op.index)
      return
    }
    case "room.add":
      insert(
        must(
          site.floors.find((f) => f.id === op.floorId),
          `Floor ${op.floorId}`
        ).rooms,
        op.room,
        op.index
      )
      return
    case "room.rename":
      must(findRoom(site, op.roomId), `Room ${op.roomId}`).room.name = op.name
      return
    case "room.remove": {
      const found = must(findRoom(site, op.roomId), `Room ${op.roomId}`)
      found.floor.rooms.splice(found.index, 1)
      unlinkRoom(site, op.roomId)
      return
    }
    case "room.move": {
      const found = must(findRoom(site, op.roomId), `Room ${op.roomId}`)
      const target = must(
        site.floors.find((f) => f.id === op.floorId),
        `Floor ${op.floorId}`
      )
      found.floor.rooms.splice(found.index, 1)
      insert(target.rooms, found.room, op.index)
      return
    }
    case "panel.add":
      insert(site.panels, op.panel, op.index)
      return
    case "panel.update": {
      const panel = panelOf(site, op.panelId)
      checkRoomRef(site, op.patch.roomId)
      Object.assign(panel, op.patch)
      for (const m of panel.modules)
        if (m.row > panel.rowCount) m.row = panel.rowCount
      sortModules(panel)
      return
    }
    case "panel.remove":
      panelOf(site, op.panelId)
      site.panels = site.panels.filter((p) => p.id !== op.panelId)
      return
    case "module.add": {
      const panel = panelOf(site, op.panelId)
      const existing = new Set(panel.modules.map((m) => m.id))
      for (const m of op.modules) {
        if (existing.has(m.id))
          throw new OpError(`Module ${m.id} already exists`)
        existing.add(m.id)
        if (m.row > panel.rowCount) panel.rowCount = m.row
      }
      let at = panel.modules.length
      if (op.afterId) {
        at = panel.modules.findIndex((m) => m.id === op.afterId) + 1
        if (at === 0) throw new OpError(`Module ${op.afterId} not found`)
      }
      panel.modules.splice(at, 0, ...op.modules)
      sortModules(panel)
      return
    }
    case "module.update": {
      const panel = panelOf(site, op.panelId)
      const m = moduleOf(panel, op.moduleId)
      if (op.patch.rcdId) {
        const rcd = moduleOf(panel, op.patch.rcdId)
        if (rcd.type !== "rcd") throw new OpError(`${rcd.code} is not an RCD`)
      }
      Object.assign(m, op.patch)
      if (op.patch.type && op.patch.type !== "rcd") {
        for (const other of panel.modules)
          if (other.rcdId === m.id) other.rcdId = null
      }
      if (m.type === "rcd" || m.type === "main") m.rcdId = null
      return
    }
    case "module.remove": {
      const panel = panelOf(site, op.panelId)
      const ids = new Set(op.moduleIds)
      panel.modules = panel.modules.filter((m) => !ids.has(m.id))
      for (const m of panel.modules)
        if (m.rcdId && ids.has(m.rcdId)) m.rcdId = null
      return
    }
    case "module.move": {
      const panel = panelOf(site, op.panelId)
      const m = moduleOf(panel, op.moduleId)
      const row = Math.max(1, Math.round(op.row))
      if (row > panel.rowCount) panel.rowCount = row
      panel.modules = panel.modules.filter((x) => x.id !== m.id)
      m.row = row
      const inRow = panel.modules.filter((x) => x.row === row)
      const index = clampIndex(op.index, inRow.length)
      const before = inRow[index]
      const at = before
        ? panel.modules.indexOf(before)
        : (() => {
            const last = inRow[inRow.length - 1]
            if (last) return panel.modules.indexOf(last) + 1
            const next = panel.modules.findIndex((x) => x.row > row)
            return next < 0 ? panel.modules.length : next
          })()
      panel.modules.splice(at, 0, m)
      sortModules(panel)
      return
    }
    case "rcd.assign": {
      const panel = panelOf(site, op.panelId)
      if (op.rcdId) {
        const rcd = moduleOf(panel, op.rcdId)
        if (rcd.type !== "rcd") throw new OpError(`${rcd.code} is not an RCD`)
      }
      for (const id of op.moduleIds) {
        const m = moduleOf(panel, id)
        if (m.type === "breaker" || m.type === "other") m.rcdId = op.rcdId
      }
      return
    }
    case "point.add": {
      const m = moduleOf(panelOf(site, op.panelId), op.moduleId)
      for (const p of op.points) checkRoomRef(site, p.roomId)
      m.points.push(...op.points)
      return
    }
    case "point.update": {
      const m = moduleOf(panelOf(site, op.panelId), op.moduleId)
      checkRoomRef(site, op.patch.roomId)
      Object.assign(
        must(
          m.points.find((p) => p.id === op.pointId),
          `Point ${op.pointId}`
        ),
        op.patch
      )
      return
    }
    case "point.remove": {
      const m = moduleOf(panelOf(site, op.panelId), op.moduleId)
      m.points = m.points.filter((p) => p.id !== op.pointId)
      return
    }
    case "point.move": {
      const panel = panelOf(site, op.panelId)
      const from = must(
        panel.modules.find((m) => m.points.some((p) => p.id === op.pointId)),
        `Point ${op.pointId}`
      )
      const to = moduleOf(panel, op.toModuleId)
      const i = from.points.findIndex((p) => p.id === op.pointId)
      const [point] = from.points.splice(i, 1)
      if (point) insert(to.points, point, op.index)
      return
    }
    case "cabinet.add":
      insert(site.cabinets, op.cabinet, op.index)
      return
    case "cabinet.update": {
      const cabinet = cabinetOf(site, op.cabinetId)
      checkRoomRef(site, op.patch.roomId)
      Object.assign(cabinet, op.patch)
      return
    }
    case "cabinet.remove":
      cabinetOf(site, op.cabinetId)
      site.cabinets = site.cabinets.filter((c) => c.id !== op.cabinetId)
      return
    case "port.set": {
      const cabinet = cabinetOf(site, op.cabinetId)
      checkRoomRef(site, op.patch.roomId)
      const n = Math.round(op.n)
      if (n < 1) throw new OpError(`Port ${op.n} is not valid`)
      if (n > cabinet.portCount) cabinet.portCount = n
      let port = cabinet.ports.find((p) => p.n === n)
      if (!port) {
        port = { n, roomId: null, jack: "", device: "", poe: false }
        cabinet.ports.push(port)
        cabinet.ports.sort((a, b) => a.n - b.n)
      }
      Object.assign(port, op.patch)
      return
    }
    case "port.clear": {
      const cabinet = cabinetOf(site, op.cabinetId)
      const ns = new Set(op.ns)
      cabinet.ports = cabinet.ports.filter((p) => !ns.has(p.n))
      return
    }
  }
}

function unlinkRoom(site: Site, roomId: string) {
  for (const panel of site.panels) {
    if (panel.roomId === roomId) panel.roomId = null
    for (const m of panel.modules)
      for (const p of m.points) if (p.roomId === roomId) p.roomId = null
  }
  for (const cabinet of site.cabinets) {
    if (cabinet.roomId === roomId) cabinet.roomId = null
    for (const p of cabinet.ports) if (p.roomId === roomId) p.roomId = null
  }
}

export function applyOps(site: Site, ops: readonly Op[]): Site {
  const draft = structuredClone(site)
  for (const op of ops) apply(draft, op)
  return draft
}

export function applyOp(site: Site, op: Op): Site {
  return applyOps(site, [op])
}
