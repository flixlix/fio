import { z } from "zod"

export const SCHEMA_VERSION = 1

export const pointKinds = ["light", "socket", "appliance"] as const
export const moduleTypes = ["breaker", "rcd", "main", "other"] as const

export const limits = {
  id: 64,
  name: 80,
  text: 120,
  code: 16,
  rating: 32,
  jack: 40,
  rows: 20,
  units: 12,
  minUnitsPerRow: 4,
  maxUnitsPerRow: 48,
  ports: 192,
} as const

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

export const pointSchema = z.object({
  id: idSchema,
  roomId: idSchema.nullable(),
  name: z.string().trim().min(1).max(limits.text),
  kind: z.enum(pointKinds),
})

export const moduleSchema = z.object({
  id: idSchema,
  code: z.string().trim().min(1).max(limits.code),
  type: z.enum(moduleTypes),
  rating: z.string().trim().max(limits.rating),
  label: z.string().trim().max(limits.text),
  row: z.number().int().min(1).max(limits.rows),
  units: z.number().int().min(1).max(limits.units),
  rcdId: idSchema.nullable(),
  points: z.array(pointSchema),
})

export const panelSchema = z.object({
  id: idSchema,
  name: nameSchema,
  roomId: idSchema.nullable(),
  rowCount: z.number().int().min(1).max(limits.rows),
  unitsPerRow: z
    .number()
    .int()
    .min(limits.minUnitsPerRow)
    .max(limits.maxUnitsPerRow),
  modules: z.array(moduleSchema),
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
})

export type PointKind = (typeof pointKinds)[number]
export type ModuleType = (typeof moduleTypes)[number]
export type Room = z.infer<typeof roomSchema>
export type Floor = z.infer<typeof floorSchema>
export type Point = z.infer<typeof pointSchema>
export type Module = z.infer<typeof moduleSchema>
export type Panel = z.infer<typeof panelSchema>
export type Port = z.infer<typeof portSchema>
export type Cabinet = z.infer<typeof cabinetSchema>
export type Site = z.infer<typeof siteSchema>

export const moduleTypeLabels: Record<ModuleType, string> = {
  breaker: "Breaker",
  rcd: "RCD",
  main: "Main switch",
  other: "Other",
}

export const pointKindLabels: Record<PointKind, string> = {
  light: "Light",
  socket: "Socket",
  appliance: "Appliance",
}
