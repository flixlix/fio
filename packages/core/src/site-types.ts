import type { Panel, Site, Switch, ThingKind } from "./schema"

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

export type PanelIndex = {
  panel: Panel
  rows: { row: number; switches: PanelSwitch[] }[]
  cols: number
  switches: PanelSwitch[]
}

export type IndexEntry = {
  kind: ThingKind
  roomId: string | null
  room: string
  name: string
  sw: PanelSwitch
  haystack: string
  words: string[]
}

export type FloorView = { id: string; name: string; rooms: RoomView[] }

export type SiteIndex = {
  site: Site
  name: string
  panels: PanelIndex[]
  switches: PanelSwitch[]
  breakers: PanelSwitch[]
  rcds: PanelSwitch[]
  entries: IndexEntry[]
  floors: FloorView[]
  rooms: RoomView[]
  byKey: Map<string, PanelSwitch>
  roomById: Map<string, RoomView>
  roomBySlug: Map<string, RoomView>
}
