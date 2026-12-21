import { z } from "zod"
import { newCabinet, newPanel, newSite } from "./actions"
import { compareCodes, defaultSlots } from "./codes"
import { createId } from "./ids"
import { ImportError, parseSite } from "./parse"
import { limits, switchTypes, thingKinds } from "./schema"
import type {
  Cabinet,
  Floor,
  Panel,
  Site,
  Switch,
  SwitchType,
  Thing,
  ThingKind,
} from "./schema"

const STANDARD_SLOTS_PER_ROW = 12

const prototypeThingSchema = z.object({
  room: z.coerce.string().optional(),
  name: z.coerce.string().optional(),
  kind: z.string().optional(),
})

const prototypeSwitchSchema = z.object({
  id: z.string().optional(),
  code: z.coerce.string().optional(),
  type: z.string().optional(),
  rating: z.coerce.string().optional(),
  label: z.coerce.string().optional(),
  row: z.coerce.number().optional(),
  pos: z.coerce.number().optional(),
  units: z.coerce.number().optional(),
  rcd: z.string().nullable().optional(),
  points: z.array(prototypeThingSchema).optional(),
})

const prototypePortSchema = z.object({
  n: z.coerce.number(),
  room: z.coerce.string().optional(),
  jack: z.coerce.string().optional(),
  device: z.coerce.string().optional(),
  poe: z.boolean().optional(),
})

const prototypeFloorSchema = z.object({
  name: z.string(),
  rooms: z.array(z.string()).optional(),
})

const prototypeSchema = z.object({
  site: z
    .object({
      name: z.string().optional(),
      portCount: z.coerce.number().optional(),
      floors: z.array(prototypeFloorSchema).optional(),
    })
    .optional(),
  modules: z.array(prototypeSwitchSchema).optional(),
  ports: z.array(prototypePortSchema).optional(),
})

type PrototypeSwitch = z.infer<typeof prototypeSwitchSchema>
type PrototypePort = z.infer<typeof prototypePortSchema>
type PrototypeFloor = { name: string; rooms?: string[] | undefined }
type RoomFor = (name: string | undefined) => string | null

const switchTypeSchema = z.enum(switchTypes)
const thingKindSchema = z.enum(thingKinds)

function switchTypeOf(value: string | undefined): SwitchType {
  const parsed = switchTypeSchema.safeParse(value)
  return parsed.success ? parsed.data : "breaker"
}

function thingKindOf(value: string | undefined): ThingKind {
  const parsed = thingKindSchema.safeParse(value)
  return parsed.success ? parsed.data : "socket"
}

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

function convertThings(
  things: PrototypeSwitch["points"],
  roomFor: RoomFor
): Thing[] {
  return (things ?? []).flatMap((p) => {
    const name = p.name?.trim() ?? ""
    if (name === "") return []
    return [
      {
        id: createId("pt"),
        name,
        kind: thingKindOf(p.kind),
        roomId: roomFor(p.room),
      },
    ]
  })
}

function convertSwitch(
  m: PrototypeSwitch,
  index: number,
  roomFor: RoomFor
): Switch {
  const type = switchTypeOf(m.type)
  const code = m.code?.trim() ?? ""
  return {
    id: createId("mod"),
    code: code === "" ? `?${index + 1}` : code,
    type,
    rating: m.rating ?? "",
    label: m.label ?? "",
    row: clamp(m.row ?? 1, limits.rows),
    slots: clamp(m.units ?? defaultSlots(type), limits.slots),
    rcdId: null,
    things: convertThings(m.points, roomFor),
  }
}

function linkRcds(source: PrototypeSwitch[], switches: Switch[]) {
  const idMap = new Map(
    source.flatMap((m, i) => {
      const target = switches[i]
      return typeof m.id === "string" && target ? [[m.id, target]] : []
    })
  )
  for (const [i, m] of source.entries()) {
    const sw = switches[i]
    const rcd = typeof m.rcd === "string" ? idMap.get(m.rcd) : null
    const canLink = sw?.type === "breaker" || sw?.type === "other"
    if (sw && canLink && rcd?.type === "rcd") sw.rcdId = rcd.id
  }
}

function convertPanel(source: PrototypeSwitch[], roomFor: RoomFor): Panel {
  const sorted = source
    .map((m, i) => ({ m, i }))
    .toSorted(
      (a, b) =>
        (a.m.row ?? 1) - (b.m.row ?? 1) ||
        (a.m.pos ?? a.i) - (b.m.pos ?? b.i) ||
        compareCodes(a.m.code ?? "", b.m.code ?? "")
    )
    .map(({ m }) => m)
  const switches = sorted.map((m, i) => convertSwitch(m, i, roomFor))
  linkRcds(sorted, switches)
  const panel = newPanel()
  panel.switches = switches
  panel.rowCount = Math.max(1, ...switches.map((m) => m.row))
  const widths = Array.from({ length: panel.rowCount }, (_, r) =>
    switches.filter((m) => m.row === r + 1).reduce((n, m) => n + m.slots, 0)
  )
  panel.slotsPerRow = Math.max(STANDARD_SLOTS_PER_ROW, ...widths)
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

type PrototypeData = z.infer<typeof prototypeSchema>

function readPrototype(value: unknown): PrototypeData {
  const parsed = prototypeSchema.safeParse(value)
  if (parsed.success) return parsed.data
  throw new ImportError(
    "This file is not a fio prototype export.",
    parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
  )
}

function siteNameOf(name: string): string {
  return name.trim() === "" ? "Imported home" : name
}

export function fromPrototype(value: unknown): Site {
  const {
    site: meta = {},
    modules: switches = [],
    ports = [],
  } = readPrototype(value)
  const { name = "", portCount = 0, floors = [] } = meta
  const site = newSite(siteNameOf(name), { panel: false, cabinet: false })
  const book = createRoomBook(floors)
  if (switches.length > 0) {
    site.panels.push(convertPanel(switches, book.roomFor))
  }
  if (ports.length > 0 || portCount > 0) {
    site.cabinets.push(convertCabinet(ports, portCount, book.roomFor))
  }
  site.floors = book.floors
  return parseSite(site)
}
