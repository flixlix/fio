import { z } from "zod"

export const SCHEMA_VERSION = 1

export const thingKinds = ["light", "socket", "appliance"] as const
export const switchTypes = ["breaker", "rcd", "main", "other"] as const

export const limits = {
  id: 64,
  name: 80,
  text: 120,
  code: 16,
  rating: 32,
  jack: 40,
  phone: 40,
  rows: 20,
  slots: 12,
  minSlotsPerRow: 4,
  maxSlotsPerRow: 48,
  minSlotWidthMm: 12,
  maxSlotWidthMm: 30,
  ports: 192,
} as const

export const phoneSchema = z.string().trim().max(limits.phone)
export const idSchema = z.string().min(1).max(limits.id)
const nameSchema = z.string().trim().min(1).max(limits.name)

export const roomSchema = z.object({
  id: idSchema,
  name: nameSchema,
})

export const floorSchema = z.object({
  id: idSchema,
  name: nameSchema,
  rooms: z.array(roomSchema),
})

export const thingSchema = z.object({
  id: idSchema,
  roomId: idSchema.nullable(),
  name: z.string().trim().min(1).max(limits.text),
  kind: z.enum(thingKinds),
})

export const switchSchema = z.object({
  id: idSchema,
  code: z.string().trim().min(1).max(limits.code),
  type: z.enum(switchTypes),
  rating: z.string().trim().max(limits.rating),
  label: z.string().trim().max(limits.text),
  row: z.number().int().min(1).max(limits.rows),
  slots: z.number().int().min(1).max(limits.slots),
  rcdId: idSchema.nullable(),
  things: z.array(thingSchema),
})

export const panelSchema = z.object({
  id: idSchema,
  name: nameSchema,
  roomId: idSchema.nullable(),
  rowCount: z.number().int().min(1).max(limits.rows),
  slotsPerRow: z
    .number()
    .int()
    .min(limits.minSlotsPerRow)
    .max(limits.maxSlotsPerRow),
  slotWidthMm: z
    .number()
    .min(limits.minSlotWidthMm)
    .max(limits.maxSlotWidthMm)
    .exactOptional(),
  switches: z.array(switchSchema),
})

export const portSchema = z.object({
  n: z.number().int().min(1).max(limits.ports),
  roomId: idSchema.nullable(),
  jack: z.string().trim().max(limits.jack),
  device: z.string().trim().max(limits.name),
  poe: z.boolean(),
})

export const cabinetSchema = z.object({
  id: idSchema,
  name: nameSchema,
  roomId: idSchema.nullable(),
  portCount: z.number().int().min(0).max(limits.ports),
  ports: z.array(portSchema),
})

export const siteSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: idSchema,
  name: nameSchema,
  version: z.number().int().min(0).default(0),
  updatedAt: z.iso.datetime(),
  floors: z.array(floorSchema),
  panels: z.array(panelSchema),
  cabinets: z.array(cabinetSchema),
  electricianPhone: phoneSchema.exactOptional(),
})

export type ThingKind = (typeof thingKinds)[number]
export type SwitchType = (typeof switchTypes)[number]
export type Room = z.infer<typeof roomSchema>
export type Floor = z.infer<typeof floorSchema>
export type Thing = z.infer<typeof thingSchema>
export type Switch = z.infer<typeof switchSchema>
export type Panel = z.infer<typeof panelSchema>
export type Port = z.infer<typeof portSchema>
export type Cabinet = z.infer<typeof cabinetSchema>
export type Site = z.infer<typeof siteSchema>

export const switchTypeLabels: Record<SwitchType, string> = {
  breaker: "Breaker",
  rcd: "RCD",
  main: "Main switch",
  other: "Other",
}

export const thingKindLabels: Record<ThingKind, string> = {
  light: "Light",
  socket: "Socket",
  appliance: "Appliance",
}
