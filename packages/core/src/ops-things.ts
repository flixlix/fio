import {
  checkRoomRef,
  insert,
  insertAt,
  must,
  panelOf,
  switchOf,
} from "./op-helpers"
import { OpError } from "./op-types"
import type { OpHandlers, OpOf } from "./op-types"
import type { Cabinet, Port, Site } from "./schema"

type ThingOpType =
  | "thing.add"
  | "thing.update"
  | "thing.remove"
  | "thing.move"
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

function moveThing(site: Site, op: OpOf<"thing.move">) {
  const panel = panelOf(site, op.panelId)
  const from = must(
    panel.switches.find((m) => m.things.some((p) => p.id === op.thingId)),
    `Thing ${op.thingId}`
  )
  const to = switchOf(panel, op.toSwitchId)
  const i = from.things.findIndex((p) => p.id === op.thingId)
  const [thing] = from.things.splice(i, 1)
  if (thing) insertAt(to.things, thing, op.index)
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

export const thingHandlers: OpHandlers<ThingOpType> = {
  "thing.add": (site, op) => {
    const m = switchOf(panelOf(site, op.panelId), op.switchId)
    for (const p of op.things) checkRoomRef(site, p.roomId)
    m.things.push(...op.things)
  },
  "thing.update": (site, op) => {
    const m = switchOf(panelOf(site, op.panelId), op.switchId)
    checkRoomRef(site, op.patch.roomId)
    const thing = must(
      m.things.find((p) => p.id === op.thingId),
      `Thing ${op.thingId}`
    )
    Object.assign(thing, op.patch)
  },
  "thing.remove": (site, op) => {
    const m = switchOf(panelOf(site, op.panelId), op.switchId)
    m.things = m.things.filter((p) => p.id !== op.thingId)
  },
  "thing.move": (site, op) => {
    moveThing(site, op)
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
