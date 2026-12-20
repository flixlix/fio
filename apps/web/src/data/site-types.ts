import type { Cabinet, Module, Panel, PointKind, Site } from "@workspace/core"

export type RoomView = {
  id: string
  name: string
  slug: string
  floor: string
}

export type PointView = {
  id: string
  roomId: string | null
  room: string
  name: string
  kind: PointKind
}

export type PanelModule = Omit<Module, "points"> & {
  key: string
  slot: number
  panelId: string
  points: PointView[]
  upstream: PanelModule | null
  protects: PanelModule[]
}

export type PortView = {
  key: string
  n: number
  roomId: string | null
  room: string
  jack: string
  device: string
  poe: boolean
  cabinetId: string
}

export type PanelIndex = {
  panel: Panel
  rows: { row: number; modules: PanelModule[] }[]
  cols: number
  modules: PanelModule[]
}

export type CabinetIndex = {
  cabinet: Cabinet
  ports: PortView[]
  portByN: Map<number, PortView>
  portCount: number
  ordinal: number
}

export type IndexEntryKind = PointKind | "data"

export type IndexEntry = {
  kind: IndexEntryKind
  roomId: string | null
  room: string
  name: string
  module: PanelModule | null
  port: PortView | null
  haystack: string
  words: string[]
}

export type FloorView = { id: string; name: string; rooms: RoomView[] }

export type SiteIndex = {
  site: Site
  name: string
  panels: PanelIndex[]
  cabinets: CabinetIndex[]
  modules: PanelModule[]
  breakers: PanelModule[]
  rcds: PanelModule[]
  ports: PortView[]
  entries: IndexEntry[]
  floors: FloorView[]
  rooms: RoomView[]
  byKey: Map<string, PanelModule>
  roomById: Map<string, RoomView>
  roomBySlug: Map<string, RoomView>
}
