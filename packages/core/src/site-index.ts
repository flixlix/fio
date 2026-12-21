import { layoutPanel } from "./derive"
import type { PlacedModule } from "./derive"
import type { Cabinet, Panel, Point, Site } from "./schema"

import type {
  CabinetIndex,
  FloorView,
  IndexEntry,
  PanelIndex,
  PanelModule,
  PointView,
  RoomView,
  SiteIndex,
} from "./site-types"
import {
  isUnplaced,
  pointEntries,
  portEntries,
  roomField,
} from "./site-entries"
import type { RoomLookup } from "./site-entries"
import { slugify } from "./text"

export type {
  CabinetIndex,
  FloorView,
  IndexEntry,
  IndexEntryKind,
  PanelIndex,
  PanelModule,
  PointView,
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

function toPointView(point: Point, rooms: RoomLookup): PointView {
  return {
    id: point.id,
    roomId: point.roomId,
    room: roomField(rooms, point.roomId, "name"),
    name: point.name,
    kind: point.kind,
  }
}

type PanelContext = { rooms: RoomLookup; byKey: Map<string, PanelModule> }

function toModuleView(
  { module, slot }: PlacedModule,
  panelId: string,
  context: PanelContext
): PanelModule {
  const key = freeKey(context.byKey, module.code.toUpperCase())
  const view: PanelModule = {
    ...module,
    key,
    slot,
    panelId,
    points: module.points.map((point) => toPointView(point, context.rooms)),
    upstream: null,
    protects: [],
  }
  context.byKey.set(key, view)
  return view
}

function linkRcds(modules: PanelModule[]) {
  const byId = new Map(modules.map((m) => [m.id, m]))
  for (const m of modules) {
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
    .filter((r) => r.modules.length > 0)
    .map((r) => ({
      row: r.row,
      modules: r.modules.map((placed) =>
        toModuleView(placed, panel.id, context)
      ),
    }))
  const modules = rows.flatMap((r) => r.modules)
  linkRcds(modules)
  const used = Math.max(0, ...layout.map((r) => r.usedUnits))
  return { panel, rows, modules, cols: Math.max(panel.unitsPerRow, used) }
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
  const byKey = new Map<string, PanelModule>()
  const panels = site.panels.map((panel) =>
    buildPanel(panel, { rooms: roomById, byKey })
  )
  const cabinets = site.cabinets.map((cabinet, c) =>
    buildCabinet(cabinet, c + 1, roomById)
  )
  const modules = panels.flatMap((p) => p.modules)
  const ports = cabinets.flatMap((c) => c.ports)
  const entries = [
    ...pointEntries(modules, roomById),
    ...portEntries(ports, roomById),
  ]
  return {
    site,
    name: site.name,
    panels,
    cabinets,
    modules,
    breakers: modules.filter((m) => m.type === "breaker"),
    rcds: modules.filter((m) => m.type === "rcd"),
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
