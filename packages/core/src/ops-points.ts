import {
  checkRoomRef,
  insert,
  insertAt,
  moduleOf,
  must,
  panelOf,
} from "./op-helpers"
import { OpError } from "./op-types"
import type { OpHandlers, OpOf } from "./op-types"
import type { Cabinet, Port, Site } from "./schema"

type PointOpType =
  | "point.add"
  | "point.update"
  | "point.remove"
  | "point.move"
  | "cabinet.add"
  | "cabinet.update"
  | "cabinet.remove"
  | "port.set"
  | "port.clear"

function cabinetOf(site: Site, cabinetId: string): Cabinet {
  return must(
    site.cabinets.find((c) => c.id === cabinetId),
    `Cabinet ${cabinetId}`
  )
}

function movePoint(site: Site, op: OpOf<"point.move">) {
  const panel = panelOf(site, op.panelId)
  const from = must(
    panel.modules.find((m) => m.points.some((p) => p.id === op.pointId)),
    `Point ${op.pointId}`
  )
  const to = moduleOf(panel, op.toModuleId)
  const i = from.points.findIndex((p) => p.id === op.pointId)
  const [point] = from.points.splice(i, 1)
  if (point) insertAt(to.points, point, op.index)
}

function portFor(cabinet: Cabinet, n: number): Port {
  const existing = cabinet.ports.find((p) => p.n === n)
  if (existing) return existing
  const port: Port = { n, roomId: null, jack: "", device: "", poe: false }
  cabinet.ports = [...cabinet.ports, port].toSorted((a, b) => a.n - b.n)
  return port
}

function setPort(site: Site, op: OpOf<"port.set">) {
  const cabinet = cabinetOf(site, op.cabinetId)
  checkRoomRef(site, op.patch.roomId)
  const n = Math.round(op.n)
  if (n < 1) throw new OpError(`Port ${op.n} is not valid`)
  cabinet.portCount = Math.max(cabinet.portCount, n)
  Object.assign(portFor(cabinet, n), op.patch)
}

export const pointHandlers: OpHandlers<PointOpType> = {
  "point.add": (site, op) => {
    const m = moduleOf(panelOf(site, op.panelId), op.moduleId)
    for (const p of op.points) checkRoomRef(site, p.roomId)
    m.points.push(...op.points)
  },
  "point.update": (site, op) => {
    const m = moduleOf(panelOf(site, op.panelId), op.moduleId)
    checkRoomRef(site, op.patch.roomId)
    const point = must(
      m.points.find((p) => p.id === op.pointId),
      `Point ${op.pointId}`
    )
    Object.assign(point, op.patch)
  },
  "point.remove": (site, op) => {
    const m = moduleOf(panelOf(site, op.panelId), op.moduleId)
    m.points = m.points.filter((p) => p.id !== op.pointId)
  },
  "point.move": (site, op) => {
    movePoint(site, op)
  },
  "cabinet.add": (site, op) => {
    insert(site.cabinets, op.cabinet, op.index)
  },
  "cabinet.update": (site, op) => {
    const cabinet = cabinetOf(site, op.cabinetId)
    checkRoomRef(site, op.patch.roomId)
    Object.assign(cabinet, op.patch)
  },
  "cabinet.remove": (site, op) => {
    cabinetOf(site, op.cabinetId)
    site.cabinets = site.cabinets.filter((c) => c.id !== op.cabinetId)
  },
  "port.set": (site, op) => {
    setPort(site, op)
  },
  "port.clear": (site, op) => {
    const cabinet = cabinetOf(site, op.cabinetId)
    const ns = new Set(op.ns)
    cabinet.ports = cabinet.ports.filter((p) => !ns.has(p.n))
  },
}
