import {
  compareCodes,
  defaultRating,
  defaultUnits,
  guessModuleType,
  splitCode,
} from "./codes"
import { createId } from "./ids"
import type { Op } from "./op-types"
import { SCHEMA_VERSION } from "./schema"
import type {
  Cabinet,
  Floor,
  Module,
  ModuleType,
  Panel,
  Point,
  PointKind,
  Room,
  Site,
} from "./schema"

export function newRoom(name: string): Room {
  return { id: createId("room"), name: name.trim() }
}

export function newFloor(name: string, roomNames: string[] = []): Floor {
  return {
    id: createId("floor"),
    name: name.trim(),
    rooms: roomNames.map((roomName) => newRoom(roomName)),
  }
}

export function newPanel(name = "Electrical panel"): Panel {
  return {
    id: createId("panel"),
    name,
    roomId: null,
    rowCount: 1,
    unitsPerRow: 12,
    modules: [],
  }
}

export function newCabinet(name = "Network cabinet", portCount = 24): Cabinet {
  return { id: createId("cab"), name, roomId: null, portCount, ports: [] }
}

export function newSite(
  name: string,
  options: { panel?: boolean; cabinet?: boolean } = {}
): Site {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: createId("site"),
    name: name.trim() || "My home",
    version: 0,
    updatedAt: new Date().toISOString(),
    floors: [],
    panels: options.panel === false ? [] : [newPanel()],
    cabinets: options.cabinet === false ? [] : [newCabinet()],
  }
}

export function newModule(
  code: string,
  row: number,
  overrides: Partial<Omit<Module, "id">> = {}
): Module {
  const type: ModuleType = overrides.type ?? guessModuleType(code)
  return {
    id: createId("mod"),
    code: code.trim(),
    type,
    rating: defaultRating(type),
    label: "",
    row,
    units: defaultUnits(type),
    rcdId: null,
    points: [],
    ...overrides,
  }
}

export function newPoint(
  name: string,
  kind: PointKind,
  roomId: string | null = null
): Point {
  return { id: createId("pt"), name: name.trim(), kind, roomId }
}

export function addModulesOp(
  panel: Panel,
  codes: string[],
  options: { row: number; afterId?: string | null; type?: ModuleType }
): { op: Op | null; skipped: string[]; added: Module[] } {
  const taken = new Set(panel.modules.map((m) => m.code.toUpperCase()))
  const skipped: string[] = []
  const added: Module[] = []
  for (const code of codes) {
    const key = code.trim().toUpperCase()
    if (!key) continue
    if (taken.has(key)) {
      skipped.push(code)
      continue
    }
    taken.add(key)
    added.push(
      newModule(
        code,
        options.row,
        options.type
          ? {
              type: options.type,
              units: defaultUnits(options.type),
              rating: defaultRating(options.type),
            }
          : {}
      )
    )
  }
  return {
    op:
      added.length > 0
        ? {
            type: "module.add",
            panelId: panel.id,
            modules: added,
            afterId: options.afterId ?? null,
          }
        : null,
    skipped,
    added,
  }
}

export function duplicateModuleOp(panel: Panel, moduleId: string): Op | null {
  const source = panel.modules.find((m) => m.id === moduleId)
  if (!source) return null
  const { prefix, n } = splitCode(source.code)
  const taken = new Set(panel.modules.map((m) => m.code.toUpperCase()))
  let code = `${source.code}′`
  if (n !== null) {
    let next = n + 1
    while (taken.has(`${prefix}${next}`.toUpperCase())) next += 1
    code = `${prefix}${next}`
  }
  const copy: Module = {
    ...structuredClone(source),
    id: createId("mod"),
    code,
    points: source.points.map((p) => ({ ...p, id: createId("pt") })),
  }
  return {
    type: "module.add",
    panelId: panel.id,
    modules: [copy],
    afterId: source.id,
  }
}

export function renumberOps(panel: Panel, prefix: string, start = 1): Op[] {
  const targets = panel.modules.filter(
    (m) => splitCode(m.code).prefix.toUpperCase() === prefix.toUpperCase()
  )
  const temp = targets.map((m) => ({
    type: "module.update" as const,
    panelId: panel.id,
    moduleId: m.id,
    patch: { code: `${m.id}~` },
  }))
  const final = targets.map((m, i) => ({
    type: "module.update" as const,
    panelId: panel.id,
    moduleId: m.id,
    patch: { code: `${prefix}${start + i}` },
  }))
  return [...temp, ...final]
}

export function sortedByCode(modules: Module[]): Module[] {
  return modules.toSorted((a, b) => compareCodes(a.code, b.code))
}
