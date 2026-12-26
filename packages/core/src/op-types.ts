import type { Floor, Panel, Room, Site, Switch, Thing } from "./schema"

export type SwitchPatch = Partial<
  Pick<Switch, "code" | "type" | "rating" | "label" | "slots" | "gap" | "rcdId">
>
export type PanelPatch = Partial<
  Pick<Panel, "name" | "roomId" | "rowCount" | "slotsPerRow"> & {
    slotWidthMm: number | null
  }
>
export type ThingPatch = Partial<Pick<Thing, "name" | "kind" | "roomId">>

export type OpPayloads = {
  "site.rename": { name: string }
  "electrician.set": { phone: string }
  "floor.add": { floor: Floor; index?: number }
  "floor.rename": { floorId: string; name: string }
  "floor.remove": { floorId: string }
  "floor.move": { floorId: string; index: number }
  "room.add": { floorId: string; room: Room; index?: number }
  "room.rename": { roomId: string; name: string }
  "room.remove": { roomId: string }
  "room.move": { roomId: string; floorId: string; index: number }
  "panel.add": { panel: Panel; index?: number }
  "panel.update": { panelId: string; patch: PanelPatch }
  "panel.remove": { panelId: string }
  "switch.add": { panelId: string; switches: Switch[]; afterId?: string | null }
  "switch.update": { panelId: string; switchId: string; patch: SwitchPatch }
  "switch.remove": { panelId: string; switchIds: string[] }
  "switch.move": {
    panelId: string
    switchId: string
    row: number
    index: number
  }
  "rcd.assign": { panelId: string; rcdId: string | null; switchIds: string[] }
  "thing.add": { panelId: string; switchId: string; things: Thing[] }
  "thing.update": {
    panelId: string
    switchId: string
    thingId: string
    patch: ThingPatch
  }
  "thing.remove": { panelId: string; switchId: string; thingId: string }
  "thing.move": {
    panelId: string
    thingId: string
    toSwitchId: string
    index: number
  }
}

export type OpType = keyof OpPayloads

export type OpOf<K extends OpType> = { type: K } & OpPayloads[K]

export type Op = { [K in OpType]: OpOf<K> }[OpType]

export type OpHandlers<K extends OpType = OpType> = {
  [P in K]: (site: Site, op: OpOf<P>) => void
}

export class OpError extends Error {
  public constructor(message: string) {
    super(message)
    this.name = "OpError"
  }
}
