import { limits, moduleTypes, pointKinds } from "@workspace/core"
import { z } from "zod"

const name = z.string().trim().min(1).max(limits.name)
const optionalId = z.string().min(1).max(limits.id).optional()

export const pointSpecSchema = z.strictObject({
  id: optionalId,
  name: z.string().trim().min(1).max(limits.text),
  kind: z.enum(pointKinds),
  room: z.string().optional(),
})

export const moduleObjectSchema = z.strictObject({
  id: optionalId,
  code: z.string().trim().min(1).max(limits.code),
  type: z.enum(moduleTypes).optional(),
  rating: z.string().optional(),
  label: z.string().optional(),
  units: z.number().int().min(1).max(limits.units).optional(),
  rcd: z.string().optional(),
  points: z.array(pointSpecSchema).default([]),
})

export const moduleSpecSchema = z.union([z.string(), moduleObjectSchema])

export const panelSpecSchema = z.strictObject({
  id: optionalId,
  name: name.default("Electrical panel"),
  room: z.string().optional(),
  unitsPerRow: z
    .number()
    .int()
    .min(limits.minUnitsPerRow)
    .max(limits.maxUnitsPerRow)
    .default(12),
  rows: z.array(z.array(moduleSpecSchema)).min(1).max(limits.rows),
})

export const portSpecSchema = z.strictObject({
  n: z.number().int().min(1).max(limits.ports),
  room: z.string().optional(),
  jack: z.string().default(""),
  device: z.string().default(""),
  poe: z.boolean().default(false),
})

export const cabinetSpecSchema = z.strictObject({
  id: optionalId,
  name: name.default("Network cabinet"),
  room: z.string().optional(),
  portCount: z.number().int().min(0).max(limits.ports).default(24),
  ports: z.array(portSpecSchema).default([]),
})

export const roomSpecSchema = z.union([
  name,
  z.strictObject({ id: optionalId, name }),
])

export const floorSpecSchema = z.strictObject({
  id: optionalId,
  name,
  rooms: z.array(roomSpecSchema).default([]),
})

export const scenarioSchema = z.strictObject({
  id: optionalId,
  name,
  updatedAt: z.iso.datetime().optional(),
  floors: z.array(floorSpecSchema).default([]),
  panels: z.array(panelSpecSchema).default([]),
  cabinets: z.array(cabinetSpecSchema).default([]),
})

export type Scenario = z.infer<typeof scenarioSchema>
export type PanelSpec = z.infer<typeof panelSpecSchema>
export type ModuleObject = z.infer<typeof moduleObjectSchema>
export type ModuleSpec = z.infer<typeof moduleSpecSchema>
export type CabinetSpec = z.infer<typeof cabinetSpecSchema>
export type FloorSpec = z.infer<typeof floorSpecSchema>
