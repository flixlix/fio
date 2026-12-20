import { z } from "zod"
import {
  cabinetSchema,
  floorSchema,
  idSchema,
  moduleSchema,
  panelSchema,
  pointSchema,
  portSchema,
  roomSchema,
} from "./schema"

const index = z.number().int()
const panel = panelSchema.shape
const mod = moduleSchema.shape
const point = pointSchema.shape
const cabinet = cabinetSchema.shape
const port = portSchema.shape
const nullableId = idSchema.nullable()

const site = [
  z.object({ type: z.literal("site.rename"), name: z.string() }),
  z.object({
    type: z.literal("floor.add"),
    floor: floorSchema,
    index: index.exactOptional(),
  }),
  z.object({
    type: z.literal("floor.rename"),
    floorId: idSchema,
    name: z.string(),
  }),
  z.object({ type: z.literal("floor.remove"), floorId: idSchema }),
  z.object({ type: z.literal("floor.move"), floorId: idSchema, index }),
  z.object({
    type: z.literal("room.add"),
    floorId: idSchema,
    room: roomSchema,
    index: index.exactOptional(),
  }),
  z.object({
    type: z.literal("room.rename"),
    roomId: idSchema,
    name: z.string(),
  }),
  z.object({ type: z.literal("room.remove"), roomId: idSchema }),
  z.object({
    type: z.literal("room.move"),
    roomId: idSchema,
    floorId: idSchema,
    index,
  }),
] as const

const panels = [
  z.object({
    type: z.literal("panel.add"),
    panel: panelSchema,
    index: index.exactOptional(),
  }),
  z.object({
    type: z.literal("panel.update"),
    panelId: idSchema,
    patch: z.object({
      name: panel.name.exactOptional(),
      roomId: panel.roomId.exactOptional(),
      rowCount: panel.rowCount.exactOptional(),
      unitsPerRow: panel.unitsPerRow.exactOptional(),
    }),
  }),
  z.object({ type: z.literal("panel.remove"), panelId: idSchema }),
  z.object({
    type: z.literal("module.add"),
    panelId: idSchema,
    modules: z.array(moduleSchema),
    afterId: nullableId.exactOptional(),
  }),
  z.object({
    type: z.literal("module.update"),
    panelId: idSchema,
    moduleId: idSchema,
    patch: z.object({
      code: mod.code.exactOptional(),
      type: mod.type.exactOptional(),
      rating: mod.rating.exactOptional(),
      label: mod.label.exactOptional(),
      units: mod.units.exactOptional(),
      rcdId: mod.rcdId.exactOptional(),
    }),
  }),
  z.object({
    type: z.literal("module.remove"),
    panelId: idSchema,
    moduleIds: z.array(idSchema),
  }),
  z.object({
    type: z.literal("module.move"),
    panelId: idSchema,
    moduleId: idSchema,
    row: index,
    index,
  }),
  z.object({
    type: z.literal("rcd.assign"),
    panelId: idSchema,
    rcdId: nullableId,
    moduleIds: z.array(idSchema),
  }),
] as const

const points = [
  z.object({
    type: z.literal("point.add"),
    panelId: idSchema,
    moduleId: idSchema,
    points: z.array(pointSchema),
  }),
  z.object({
    type: z.literal("point.update"),
    panelId: idSchema,
    moduleId: idSchema,
    pointId: idSchema,
    patch: z.object({
      name: point.name.exactOptional(),
      kind: point.kind.exactOptional(),
      roomId: point.roomId.exactOptional(),
    }),
  }),
  z.object({
    type: z.literal("point.remove"),
    panelId: idSchema,
    moduleId: idSchema,
    pointId: idSchema,
  }),
  z.object({
    type: z.literal("point.move"),
    panelId: idSchema,
    pointId: idSchema,
    toModuleId: idSchema,
    index,
  }),
] as const

const network = [
  z.object({
    type: z.literal("cabinet.add"),
    cabinet: cabinetSchema,
    index: index.exactOptional(),
  }),
  z.object({
    type: z.literal("cabinet.update"),
    cabinetId: idSchema,
    patch: z.object({
      name: cabinet.name.exactOptional(),
      roomId: cabinet.roomId.exactOptional(),
      portCount: cabinet.portCount.exactOptional(),
    }),
  }),
  z.object({ type: z.literal("cabinet.remove"), cabinetId: idSchema }),
  z.object({
    type: z.literal("port.set"),
    cabinetId: idSchema,
    n: index,
    patch: z.object({
      roomId: port.roomId.exactOptional(),
      jack: port.jack.exactOptional(),
      device: port.device.exactOptional(),
      poe: port.poe.exactOptional(),
    }),
  }),
  z.object({
    type: z.literal("port.clear"),
    cabinetId: idSchema,
    ns: z.array(index),
  }),
] as const

export const opSchema = z.discriminatedUnion("type", [
  ...site,
  ...panels,
  ...points,
  ...network,
])

export const opsSchema = z.array(opSchema)
