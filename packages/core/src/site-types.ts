import type { Cabinet, Panel, Site, Switch, ThingKind } from "./schema"

export type RoomView = {
  id: string
  name: string
  slug: string
  floor: string
}

export type ThingView = {
  id: string
  roomId: string | null
  room: string
  name: string
  kind: ThingKind
}

export type PanelSwitch = Omit<Switch, "things"> & {
  key: string
  slot: number
  panelId: string
  things: ThingView[]
  upstream: PanelSwitch | null
  protects: PanelSwitch[]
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
  rows: { row: number; switches: PanelSwitch[] }[]
  cols: number
  switches: PanelSwitch[]
}

export type CabinetIndex = {
  cabinet: Cabinet
  ports: PortView[]
  portByN: Map<number, PortView>
  portCount: number
  ordinal: number
}

export type IndexEntryKind = ThingKind | "data"

export type IndexEntry = {
  kind: IndexEntryKind
  roomId: string | null
  room: string
  name: string
  sw: PanelSwitch | null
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
  switches: PanelSwitch[]
  breakers: PanelSwitch[]
  rcds: PanelSwitch[]
  ports: PortView[]
  entries: IndexEntry[]
  floors: FloorView[]
  rooms: RoomView[]
  byKey: Map<string, PanelSwitch>
  roomById: Map<string, RoomView>
  roomBySlug: Map<string, RoomView>
}
