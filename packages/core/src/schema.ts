import { z } from "zod"

export const SCHEMA_VERSION = 1

export const pointKinds = ["light", "socket", "appliance"] as const
export const moduleTypes = ["breaker", "rcd", "main", "other"] as const

export const idSchema = z.string().min(1).max(64)

export const roomSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(80),
})

export const floorSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(80),
  rooms: z.array(roomSchema),
})

export const pointSchema = z.object({
  id: idSchema,
  roomId: idSchema.nullable(),
  name: z.string().trim().min(1).max(120),
  kind: z.enum(pointKinds),
})

export const moduleSchema = z.object({
  id: idSchema,
  code: z.string().trim().min(1).max(16),
  type: z.enum(moduleTypes),
  rating: z.string().trim().max(32),
  label: z.string().trim().max(120),
  row: z.number().int().min(1).max(20),
  units: z.number().int().min(1).max(12),
  rcdId: idSchema.nullable(),
  points: z.array(pointSchema),
})

export const panelSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(80),
  roomId: idSchema.nullable(),
  rowCount: z.number().int().min(1).max(20),
  unitsPerRow: z.number().int().min(4).max(48),
  modules: z.array(moduleSchema),
})

export const portSchema = z.object({
  n: z.number().int().min(1).max(192),
  roomId: idSchema.nullable(),
  jack: z.string().trim().max(40),
  device: z.string().trim().max(80),
  poe: z.boolean(),
})

export const cabinetSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(80),
  roomId: idSchema.nullable(),
  portCount: z.number().int().min(0).max(192),
  ports: z.array(portSchema),
})

export const siteSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: idSchema,
  name: z.string().trim().min(1).max(80),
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
