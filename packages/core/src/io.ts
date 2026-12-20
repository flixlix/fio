import { z } from "zod"
import { newCabinet, newPanel, newSite } from "./actions"
import { compareCodes, defaultUnits } from "./codes"
import { createId } from "./ids"
import {
  moduleTypes,
  pointKinds,
  siteSchema,
  type Floor,
  type Module,
  type ModuleType,
  type PointKind,
  type Site,
} from "./schema"

export const EXPORT_FORMAT = "fio.site"

export class ImportError extends Error {
  constructor(
    message: string,
    readonly details: string[] = []
  ) {
    super(message)
    this.name = "ImportError"
  }
}

export function exportSite(site: Site): string {
  return JSON.stringify({ format: EXPORT_FORMAT, site }, null, 2)
}

export function parseSite(value: unknown): Site {
  const result = siteSchema.safeParse(value)
  if (!result.success)
    throw new ImportError(
      "This file is not a valid fio site.",
      result.error.issues.map(
        (i) => `${i.path.join(".") || "site"}: ${i.message}`
      )
    )
  return result.data
}

const prototypeSchema = z.object({
  site: z
    .object({
      name: z.string().optional(),
      portCount: z.coerce.number().optional(),
      floors: z
        .array(
          z.object({ name: z.string(), rooms: z.array(z.string()).optional() })
        )
        .optional(),
    })
    .optional(),
  modules: z
    .array(
      z.object({
        id: z.string().optional(),
        code: z.coerce.string().optional(),
        type: z.string().optional(),
        rating: z.coerce.string().optional(),
        label: z.coerce.string().optional(),
        row: z.coerce.number().optional(),
        pos: z.coerce.number().optional(),
        units: z.coerce.number().optional(),
        rcd: z.string().nullable().optional(),
        points: z
          .array(
            z.object({
              room: z.coerce.string().optional(),
              name: z.coerce.string().optional(),
              kind: z.string().optional(),
            })
          )
          .optional(),
      })
    )
    .optional(),
  ports: z
    .array(
      z.object({
        n: z.coerce.number(),
        room: z.coerce.string().optional(),
        jack: z.coerce.string().optional(),
        device: z.coerce.string().optional(),
        poe: z.boolean().optional(),
      })
    )
    .optional(),
})

const moduleTypeSchema = z.enum(moduleTypes)
const pointKindSchema = z.enum(pointKinds)

function moduleTypeOf(value: string | undefined): ModuleType {
  const parsed = moduleTypeSchema.safeParse(value)
  return parsed.success ? parsed.data : "breaker"
}

function pointKindOf(value: string | undefined): PointKind {
  const parsed = pointKindSchema.safeParse(value)
  return parsed.success ? parsed.data : "socket"
}

export function fromPrototype(value: unknown): Site {
  const parsed = prototypeSchema.safeParse(value)
  if (!parsed.success)
    throw new ImportError(
      "This file is not a fio prototype export.",
      parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    )
  const data = parsed.data
  const site = newSite(data.site?.name || "Imported home", {
    panel: false,
    cabinet: false,
  })
  const roomIds = new Map<string, string>()
  const floors: Floor[] = (data.site?.floors ?? []).map((f) => ({
    id: createId("floor"),
    name: f.name.trim() || "Floor",
    rooms: (f.rooms ?? [])
      .filter((r) => r.trim() && !roomIds.has(r.trim().toLowerCase()))
      .map((r) => {
        const room = { id: createId("room"), name: r.trim() }
        roomIds.set(room.name.toLowerCase(), room.id)
        return room
      }),
  }))
  let other: Floor | null = null
  const roomFor = (name: string | undefined): string | null => {
    const key = name?.trim()
    if (!key) return null
    const known = roomIds.get(key.toLowerCase())
    if (known) return known
    if (!other) {
      other = { id: createId("floor"), name: "Other rooms", rooms: [] }
      floors.push(other)
    }
    const room = { id: createId("room"), name: key }
    other.rooms.push(room)
    roomIds.set(key.toLowerCase(), room.id)
    return room.id
  }
  const mods = data.modules ?? []
  if (mods.length) {
    const panel = newPanel()
    const idMap = new Map<string, string>()
    const sorted = mods
      .map((m, i) => ({ m, i }))
      .sort(
        (a, b) =>
          (a.m.row ?? 1) - (b.m.row ?? 1) ||
          (a.m.pos ?? a.i) - (b.m.pos ?? b.i) ||
          compareCodes(a.m.code ?? "", b.m.code ?? "")
      )
    const modules: Module[] = sorted.map(({ m }, i) => {
      const id = createId("mod")
      if (m.id) idMap.set(m.id, id)
      const type = moduleTypeOf(m.type)
      return {
        id,
        code: m.code?.trim() || `?${i + 1}`,
        type,
        rating: m.rating ?? "",
        label: m.label ?? "",
        row: Math.max(1, Math.min(20, Math.round(m.row ?? 1))),
        units: Math.max(
          1,
          Math.min(12, Math.round(m.units ?? defaultUnits(type)))
        ),
        rcdId: null,
        points: (m.points ?? []).flatMap((p) => {
          const name = p.name?.trim()
          if (!name) return []
          return [
            {
              id: createId("pt"),
              name,
              kind: pointKindOf(p.kind),
              roomId: roomFor(p.room),
            },
          ]
        }),
      }
    })
    sorted.forEach(({ m }, i) => {
      const target = m.rcd ? idMap.get(m.rcd) : undefined
      const mod = modules[i]
      if (mod && target && mod.type !== "rcd" && mod.type !== "main") {
        const rcd = modules.find((x) => x.id === target)
        if (rcd?.type === "rcd") mod.rcdId = target
      }
    })
    panel.modules = modules
    panel.rowCount = Math.max(1, ...modules.map((m) => m.row))
    panel.unitsPerRow = Math.max(
      12,
      ...Array.from({ length: panel.rowCount }, (_, r) =>
        modules.filter((m) => m.row === r + 1).reduce((n, m) => n + m.units, 0)
      )
    )
    site.panels.push(panel)
  }
  const ports = data.ports ?? []
  if (ports.length || data.site?.portCount) {
    const cabinet = newCabinet()
    const seen = new Set<number>()
    cabinet.ports = ports
      .filter(
        (p) =>
          Number.isInteger(p.n) && p.n >= 1 && !seen.has(p.n) && seen.add(p.n)
      )
      .sort((a, b) => a.n - b.n)
      .map((p) => ({
        n: p.n,
        roomId: roomFor(p.room),
        jack: p.jack ?? "",
        device: p.device ?? "",
        poe: !!p.poe,
      }))
    cabinet.portCount = Math.min(
      192,
      Math.max(data.site?.portCount ?? 0, ...cabinet.ports.map((p) => p.n), 0)
    )
    site.cabinets.push(cabinet)
  }
  site.floors = floors
  return parseSite(site)
}

export function importSite(text: string): Site {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new ImportError("This is not valid JSON.")
  }
  if (!value || typeof value !== "object")
    throw new ImportError("This is not a fio export.")
  if ("format" in value && value.format === EXPORT_FORMAT && "site" in value)
    return parseSite(value.site)
  if ("schemaVersion" in value) return parseSite(value)
  if ("modules" in value || "ports" in value) return fromPrototype(value)
  throw new ImportError("This is not a fio export.")
}
