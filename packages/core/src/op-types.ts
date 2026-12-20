import type {
  Cabinet,
  Floor,
  Module,
  Panel,
  Point,
  Port,
  Room,
  Site,
} from "./schema"

export type ModulePatch = Partial<
  Pick<Module, "code" | "type" | "rating" | "label" | "units" | "rcdId">
>
export type PanelPatch = Partial<
  Pick<Panel, "name" | "roomId" | "rowCount" | "unitsPerRow">
>
export type CabinetPatch = Partial<
  Pick<Cabinet, "name" | "roomId" | "portCount">
>
export type PointPatch = Partial<Pick<Point, "name" | "kind" | "roomId">>
export type PortPatch = Partial<Omit<Port, "n">>

export type OpPayloads = {
  "site.rename": { name: string }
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
  "module.add": { panelId: string; modules: Module[]; afterId?: string | null }
  "module.update": { panelId: string; moduleId: string; patch: ModulePatch }
  "module.remove": { panelId: string; moduleIds: string[] }
  "module.move": {
    panelId: string
    moduleId: string
    row: number
    index: number
  }
  "rcd.assign": { panelId: string; rcdId: string | null; moduleIds: string[] }
  "point.add": { panelId: string; moduleId: string; points: Point[] }
  "point.update": {
    panelId: string
    moduleId: string
    pointId: string
    patch: PointPatch
  }
  "point.remove": { panelId: string; moduleId: string; pointId: string }
  "point.move": {
    panelId: string
    pointId: string
    toModuleId: string
    index: number
  }
  "cabinet.add": { cabinet: Cabinet; index?: number }
  "cabinet.update": { cabinetId: string; patch: CabinetPatch }
  "cabinet.remove": { cabinetId: string }
  "port.set": { cabinetId: string; n: number; patch: PortPatch }
  "port.clear": { cabinetId: string; ns: number[] }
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
