import { limits, switchTypes, thingKinds } from "@workspace/core"
import { z } from "zod"

const name = z.string().trim().min(1).max(limits.name)
const optionalId = z.string().min(1).max(limits.id).optional()

const thingSpecSchema = z.strictObject({
  id: optionalId,
  name: z.string().trim().min(1).max(limits.text),
  kind: z.enum(thingKinds),
  room: z.string().optional(),
})

const switchObjectSchema = z.strictObject({
  id: optionalId,
  code: z.string().trim().min(1).max(limits.code),
  type: z.enum(switchTypes).optional(),
  rating: z.string().optional(),
  label: z.string().optional(),
  slots: z.number().int().min(1).max(limits.slots).optional(),
  gap: z.number().int().min(1).max(limits.maxSlotsPerRow).optional(),
  fedBy: z.string().optional(),
  things: z.array(thingSpecSchema).default([]),
})

const switchSpecSchema = z.union([z.string(), switchObjectSchema])

const panelSpecSchema = z.strictObject({
  id: optionalId,
  name: name.default("Electrical panel"),
  room: z.string().optional(),
  slotsPerRow: z
    .number()
    .int()
    .min(limits.minSlotsPerRow)
    .max(limits.maxSlotsPerRow)
    .default(12),
  rows: z.array(z.array(switchSpecSchema)).min(1).max(limits.rows),
})

const roomSpecSchema = z.union([name, z.strictObject({ id: optionalId, name })])

const floorSpecSchema = z.strictObject({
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
})

export type Scenario = z.infer<typeof scenarioSchema>
export type PanelSpec = z.infer<typeof panelSpecSchema>
export type SwitchObject = z.infer<typeof switchObjectSchema>
export type SwitchSpec = z.infer<typeof switchSpecSchema>
export type FloorSpec = z.infer<typeof floorSpecSchema>
