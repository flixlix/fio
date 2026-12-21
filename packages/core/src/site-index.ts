import { layoutPanel } from "./derive"
import type { PlacedSwitch } from "./derive"
import type { Cabinet, Panel, Site, Thing } from "./schema"

import type {
  CabinetIndex,
  FloorView,
  IndexEntry,
  PanelIndex,
  PanelSwitch,
  RoomView,
  SiteIndex,
  ThingView,
} from "./site-types"
import {
  isUnplaced,
  portEntries,
  roomField,
  thingEntries,
} from "./site-entries"
import type { RoomLookup } from "./site-entries"
import { slugify } from "./text"

export type {
  CabinetIndex,
  FloorView,
  IndexEntry,
  IndexEntryKind,
  PanelIndex,
  PanelSwitch,
  ThingView,
  PortView,
  RoomView,
  SiteIndex,
} from "./site-types"

export const NO_ROOM: RoomView = {
  id: "",
  name: "No room",
  slug: "no-room",
  floor: "",
}

export function portKey(n: number, ordinal = 1) {
  return ordinal > 1 ? `P${n}~${ordinal}` : `P${n}`
}

function freeKey(taken: ReadonlyMap<string, unknown>, base: string) {
  if (!taken.has(base)) return base
  let n = 2
  while (taken.has(`${base}~${n}`)) n += 1
  return `${base}~${n}`
}

function roomSlug(taken: RoomLookup, roomName: string, floorName: string) {
  const named = slugify(roomName)
  const base = named === "" ? "room" : named
  if (!taken.has(base)) return base
  const withFloor = `${base}-${slugify(floorName)}`
  let slug = withFloor
  for (let n = 2; taken.has(slug); n += 1) slug = `${withFloor}-${n}`
  return slug
}

function buildFloors(site: Site) {
  const bySlug = new Map<string, RoomView>()
  const floors: FloorView[] = site.floors.map((floor) => ({
    id: floor.id,
    name: floor.name,
    rooms: floor.rooms.map((room) => {
      const view: RoomView = {
        id: room.id,
        name: room.name,
        slug: roomSlug(bySlug, room.name, floor.name),
        floor: floor.name,
      }
      bySlug.set(view.slug, view)
      return view
    }),
  }))
  return { floors, bySlug }
}

function toThingView(thing: Thing, rooms: RoomLookup): ThingView {
  return {
    id: thing.id,
    roomId: thing.roomId,
    room: roomField(rooms, thing.roomId, "name"),
    name: thing.name,
    kind: thing.kind,
  }
}

type PanelContext = { rooms: RoomLookup; byKey: Map<string, PanelSwitch> }

function toSwitchView(
  { sw, slot }: PlacedSwitch,
  panelId: string,
  context: PanelContext
): PanelSwitch {
  const key = freeKey(context.byKey, sw.code.toUpperCase())
  const view: PanelSwitch = {
    ...sw,
    key,
    slot,
    panelId,
    things: sw.things.map((thing) => toThingView(thing, context.rooms)),
    upstream: null,
    protects: [],
  }
  context.byKey.set(key, view)
  return view
}

function linkRcds(switches: PanelSwitch[]) {
  const byId = new Map(switches.map((m) => [m.id, m]))
  for (const m of switches) {
    if (m.rcdId === null) continue
    const up = byId.get(m.rcdId)
    if (up?.type !== "rcd") continue
    m.upstream = up
    up.protects.push(m)
  }
}

function buildPanel(panel: Panel, context: PanelContext): PanelIndex {
  const layout = layoutPanel(panel)
  const rows = layout
    .filter((r) => r.switches.length > 0)
    .map((r) => ({
      row: r.row,
      switches: r.switches.map((placed) =>
        toSwitchView(placed, panel.id, context)
      ),
    }))
  const switches = rows.flatMap((r) => r.switches)
  linkRcds(switches)
  const used = Math.max(0, ...layout.map((r) => r.usedSlots))
  return { panel, rows, switches, cols: Math.max(panel.slotsPerRow, used) }
}

function buildCabinet(
  cabinet: Cabinet,
  ordinal: number,
  rooms: RoomLookup
): CabinetIndex {
  const ports = cabinet.ports
    .toSorted((a, b) => a.n - b.n)
    .map((port) => ({
      key: portKey(port.n, ordinal),
      n: port.n,
      roomId: port.roomId,
      room: roomField(rooms, port.roomId, "name"),
      jack: port.jack,
      device: port.device,
      poe: port.poe,
      cabinetId: cabinet.id,
    }))
  return {
    cabinet,
    ports,
    portByN: new Map(ports.map((p) => [p.n, p])),
    portCount: Math.max(cabinet.portCount, ports.at(-1)?.n ?? 0),
    ordinal,
  }
}

function withUnplaced(
  floors: FloorView[],
  entries: IndexEntry[],
  rooms: RoomLookup
) {
  if (!entries.some((e) => isUnplaced(e, rooms))) return floors
  return [...floors, { id: "", name: NO_ROOM.name, rooms: [NO_ROOM] }]
}

export function buildSiteIndex(site: Site): SiteIndex {
  const { floors, bySlug } = buildFloors(site)
  const roomById = new Map(floors.flatMap((f) => f.rooms).map((r) => [r.id, r]))
  const byKey = new Map<string, PanelSwitch>()
  const panels = site.panels.map((panel) =>
    buildPanel(panel, { rooms: roomById, byKey })
  )
  const cabinets = site.cabinets.map((cabinet, c) =>
    buildCabinet(cabinet, c + 1, roomById)
  )
  const switches = panels.flatMap((p) => p.switches)
  const ports = cabinets.flatMap((c) => c.ports)
  const entries = [
    ...thingEntries(switches, roomById),
    ...portEntries(ports, roomById),
  ]
  return {
    site,
    name: site.name,
    panels,
    cabinets,
    switches,
    breakers: switches.filter((m) => m.type === "breaker"),
    rcds: switches.filter((m) => m.type === "rcd"),
    ports,
    entries,
    floors: withUnplaced(floors, entries, roomById),
    rooms: floors
      .flatMap((f) => f.rooms)
      .filter((r) => entries.some((e) => e.roomId === r.id)),
    byKey,
    roomById,
    roomBySlug: bySlug,
  }
}
