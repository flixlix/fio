import { z } from "zod"
import {
  cabinetSchema,
  floorSchema,
  idSchema,
  panelSchema,
  phoneSchema,
  portSchema,
  roomSchema,
  switchSchema,
  thingSchema,
} from "./schema"

const index = z.number().int()
const panel = panelSchema.shape
const sw = switchSchema.shape
const thing = thingSchema.shape
const cabinet = cabinetSchema.shape
const port = portSchema.shape
const nullableId = idSchema.nullable()

const site = [
  z.object({ type: z.literal("site.rename"), name: z.string() }),
  z.object({ type: z.literal("electrician.set"), phone: phoneSchema }),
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
      slotsPerRow: panel.slotsPerRow.exactOptional(),
      slotWidthMm: panel.slotWidthMm.unwrap().nullable().exactOptional(),
    }),
  }),
  z.object({ type: z.literal("panel.remove"), panelId: idSchema }),
  z.object({
    type: z.literal("switch.add"),
    panelId: idSchema,
    switches: z.array(switchSchema),
    afterId: nullableId.exactOptional(),
  }),
  z.object({
    type: z.literal("switch.update"),
    panelId: idSchema,
    switchId: idSchema,
    patch: z.object({
      code: sw.code.exactOptional(),
      type: sw.type.exactOptional(),
      rating: sw.rating.exactOptional(),
      label: sw.label.exactOptional(),
      slots: sw.slots.exactOptional(),
      rcdId: sw.rcdId.exactOptional(),
    }),
  }),
  z.object({
    type: z.literal("switch.remove"),
    panelId: idSchema,
    switchIds: z.array(idSchema),
  }),
  z.object({
    type: z.literal("switch.move"),
    panelId: idSchema,
    switchId: idSchema,
    row: index,
    index,
  }),
  z.object({
    type: z.literal("rcd.assign"),
    panelId: idSchema,
    rcdId: nullableId,
    switchIds: z.array(idSchema),
  }),
] as const

const things = [
  z.object({
    type: z.literal("thing.add"),
    panelId: idSchema,
    switchId: idSchema,
    things: z.array(thingSchema),
  }),
  z.object({
    type: z.literal("thing.update"),
    panelId: idSchema,
    switchId: idSchema,
    thingId: idSchema,
    patch: z.object({
      name: thing.name.exactOptional(),
      kind: thing.kind.exactOptional(),
      roomId: thing.roomId.exactOptional(),
    }),
  }),
  z.object({
    type: z.literal("thing.remove"),
    panelId: idSchema,
    switchId: idSchema,
    thingId: idSchema,
  }),
  z.object({
    type: z.literal("thing.move"),
    panelId: idSchema,
    thingId: idSchema,
    toSwitchId: idSchema,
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
  ...things,
  ...network,
])

export const opsSchema = z.array(opSchema)
