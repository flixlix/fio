import { newCabinet, newPanel, newSite } from "./actions"
import { compareCodes, defaultUnits } from "./codes"
import { createId } from "./ids"
import { parseSite } from "./parse"
import { moduleTypeOf, pointKindOf, readPrototype } from "./prototype-schema"
import type {
  PrototypeFloor,
  PrototypeModule,
  PrototypePort,
  RoomFor,
} from "./prototype-schema"
import { limits } from "./schema"
import type { Cabinet, Floor, Module, Panel, Point, Site } from "./schema"

const STANDARD_UNITS_PER_ROW = 12

function clamp(value: number, max: number): number {
  return Math.max(1, Math.min(max, Math.round(value)))
}

function createRoomBook(source: PrototypeFloor[]) {
  const roomIds = new Map<string, string>()
  const floors: Floor[] = []
  let other: Floor | null = null
  const add = (floor: Floor, name: string) => {
    const room = { id: createId("room"), name }
    floor.rooms.push(room)
    roomIds.set(name.toLowerCase(), room.id)
    return room.id
  }
  const isNew = (name: string) =>
    name !== "" && !roomIds.has(name.toLowerCase())
  for (const f of source) {
    const trimmed = f.name.trim()
    const floor: Floor = {
      id: createId("floor"),
      name: trimmed === "" ? "Floor" : trimmed,
      rooms: [],
    }
    floors.push(floor)
    const names = (f.rooms ?? []).map((r) => r.trim())
    for (const name of names.filter((n) => isNew(n))) add(floor, name)
  }
  const roomFor: RoomFor = (raw) => {
    const name = raw?.trim() ?? ""
    if (name === "") return null
    const known = roomIds.get(name.toLowerCase())
    if (typeof known === "string") return known
    if (!other) {
      other = { id: createId("floor"), name: "Other rooms", rooms: [] }
      floors.push(other)
    }
    return add(other, name)
  }
  return { floors, roomFor }
}

function convertPoints(
  points: PrototypeModule["points"],
  roomFor: RoomFor
): Point[] {
  return (points ?? []).flatMap((p) => {
    const name = p.name?.trim() ?? ""
    if (name === "") return []
    return [
      {
        id: createId("pt"),
        name,
        kind: pointKindOf(p.kind),
        roomId: roomFor(p.room),
      },
    ]
  })
}

function convertModule(
  m: PrototypeModule,
  index: number,
  roomFor: RoomFor
): Module {
  const type = moduleTypeOf(m.type)
  const code = m.code?.trim() ?? ""
  return {
    id: createId("mod"),
    code: code === "" ? `?${index + 1}` : code,
    type,
    rating: m.rating ?? "",
    label: m.label ?? "",
    row: clamp(m.row ?? 1, limits.rows),
    units: clamp(m.units ?? defaultUnits(type), limits.units),
    rcdId: null,
    points: convertPoints(m.points, roomFor),
  }
}

function linkRcds(source: PrototypeModule[], modules: Module[]) {
  const idMap = new Map(
    source.flatMap((m, i) => {
      const target = modules[i]
      return typeof m.id === "string" && target ? [[m.id, target]] : []
    })
  )
  for (const [i, m] of source.entries()) {
    const mod = modules[i]
    const rcd = typeof m.rcd === "string" ? idMap.get(m.rcd) : null
    const canLink = mod?.type === "breaker" || mod?.type === "other"
    if (mod && canLink && rcd?.type === "rcd") mod.rcdId = rcd.id
  }
}

function convertPanel(source: PrototypeModule[], roomFor: RoomFor): Panel {
  const sorted = source
    .map((m, i) => ({ m, i }))
    .toSorted(
      (a, b) =>
        (a.m.row ?? 1) - (b.m.row ?? 1) ||
        (a.m.pos ?? a.i) - (b.m.pos ?? b.i) ||
        compareCodes(a.m.code ?? "", b.m.code ?? "")
    )
    .map(({ m }) => m)
  const modules = sorted.map((m, i) => convertModule(m, i, roomFor))
  linkRcds(sorted, modules)
  const panel = newPanel()
  panel.modules = modules
  panel.rowCount = Math.max(1, ...modules.map((m) => m.row))
  const widths = Array.from({ length: panel.rowCount }, (_, r) =>
    modules.filter((m) => m.row === r + 1).reduce((n, m) => n + m.units, 0)
  )
  panel.unitsPerRow = Math.max(STANDARD_UNITS_PER_ROW, ...widths)
  return panel
}

function convertCabinet(
  source: PrototypePort[],
  portCount: number,
  roomFor: RoomFor
): Cabinet {
  const seen = new Set<number>()
  const unique = source.filter((p) => {
    const fresh = Number.isInteger(p.n) && p.n >= 1 && !seen.has(p.n)
    seen.add(p.n)
    return fresh
  })
  const cabinet = newCabinet()
  cabinet.ports = unique
    .toSorted((a, b) => a.n - b.n)
    .map((p) => ({
      n: p.n,
      roomId: roomFor(p.room),
      jack: p.jack ?? "",
      device: p.device ?? "",
      poe: p.poe === true,
    }))
  cabinet.portCount = Math.min(
    limits.ports,
    Math.max(portCount, 0, ...cabinet.ports.map((p) => p.n))
  )
  return cabinet
}

function siteNameOf(name: string): string {
  return name.trim() === "" ? "Imported home" : name
}

export function fromPrototype(value: unknown): Site {
  const { site: meta = {}, modules = [], ports = [] } = readPrototype(value)
  const { name = "", portCount = 0, floors = [] } = meta
  const site = newSite(siteNameOf(name), { panel: false, cabinet: false })
  const book = createRoomBook(floors)
  if (modules.length > 0) site.panels.push(convertPanel(modules, book.roomFor))
  if (ports.length > 0 || portCount > 0) {
    site.cabinets.push(convertCabinet(ports, portCount, book.roomFor))
  }
  site.floors = book.floors
  return parseSite(site)
}
