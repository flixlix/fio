import { z } from "zod"
import { ImportError } from "./parse"
import { moduleTypes, pointKinds } from "./schema"
import type { ModuleType, PointKind } from "./schema"

const prototypePointSchema = z.object({
  room: z.coerce.string().optional(),
  name: z.coerce.string().optional(),
  kind: z.string().optional(),
})

const prototypeModuleSchema = z.object({
  id: z.string().optional(),
  code: z.coerce.string().optional(),
  type: z.string().optional(),
  rating: z.coerce.string().optional(),
  label: z.coerce.string().optional(),
  row: z.coerce.number().optional(),
  pos: z.coerce.number().optional(),
  units: z.coerce.number().optional(),
  rcd: z.string().nullable().optional(),
  points: z.array(prototypePointSchema).optional(),
})

const prototypePortSchema = z.object({
  n: z.coerce.number(),
  room: z.coerce.string().optional(),
  jack: z.coerce.string().optional(),
  device: z.coerce.string().optional(),
  poe: z.boolean().optional(),
})

const prototypeFloorSchema = z.object({
  name: z.string(),
  rooms: z.array(z.string()).optional(),
})

const prototypeSchema = z.object({
  site: z
    .object({
      name: z.string().optional(),
      portCount: z.coerce.number().optional(),
      floors: z.array(prototypeFloorSchema).optional(),
    })
    .optional(),
  modules: z.array(prototypeModuleSchema).optional(),
  ports: z.array(prototypePortSchema).optional(),
})

export type PrototypeModule = z.infer<typeof prototypeModuleSchema>
export type PrototypePort = z.infer<typeof prototypePortSchema>
export type PrototypeFloor = { name: string; rooms?: string[] | undefined }
export type RoomFor = (name: string | undefined) => string | null

const moduleTypeSchema = z.enum(moduleTypes)
const pointKindSchema = z.enum(pointKinds)

export function moduleTypeOf(value: string | undefined): ModuleType {
  const parsed = moduleTypeSchema.safeParse(value)
  return parsed.success ? parsed.data : "breaker"
}

export function pointKindOf(value: string | undefined): PointKind {
  const parsed = pointKindSchema.safeParse(value)
  return parsed.success ? parsed.data : "socket"
}

type PrototypeData = z.infer<typeof prototypeSchema>

export function readPrototype(value: unknown): PrototypeData {
  const parsed = prototypeSchema.safeParse(value)
  if (parsed.success) return parsed.data
  throw new ImportError(
    "This file is not a fio prototype export.",
    parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
  )
}
