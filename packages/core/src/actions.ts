import {
  compareCodes,
  defaultRating,
  defaultSlots,
  guessSwitchType,
  splitCode,
} from "./codes"
import { createId } from "./ids"
import type { Op } from "./op-types"
import { SCHEMA_VERSION } from "./schema"
import type {
  Cabinet,
  Floor,
  Panel,
  Room,
  Site,
  Switch,
  SwitchType,
  Thing,
  ThingKind,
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
    slotsPerRow: 12,
    switches: [],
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

export function newSwitch(
  code: string,
  row: number,
  overrides: Partial<Omit<Switch, "id">> = {}
): Switch {
  const type: SwitchType = overrides.type ?? guessSwitchType(code)
  return {
    id: createId("sw"),
    code: code.trim(),
    type,
    rating: defaultRating(type),
    label: "",
    row,
    slots: defaultSlots(type),
    rcdId: null,
    things: [],
    ...overrides,
  }
}

export function newThing(
  name: string,
  kind: ThingKind,
  roomId: string | null = null
): Thing {
  return { id: createId("thing"), name: name.trim(), kind, roomId }
}

export function addSwitchesOp(
  panel: Panel,
  codes: string[],
  options: { row: number; afterId?: string | null; type?: SwitchType }
): { op: Op | null; skipped: string[]; added: Switch[] } {
  const taken = new Set(panel.switches.map((m) => m.code.toUpperCase()))
  const skipped: string[] = []
  const added: Switch[] = []
  for (const code of codes) {
    const key = code.trim().toUpperCase()
    if (!key) continue
    if (taken.has(key)) {
      skipped.push(code)
      continue
    }
    taken.add(key)
    added.push(
      newSwitch(
        code,
        options.row,
        options.type
          ? {
              type: options.type,
              slots: defaultSlots(options.type),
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
            type: "switch.add",
            panelId: panel.id,
            switches: added,
            afterId: options.afterId ?? null,
          }
        : null,
    skipped,
    added,
  }
}

export function duplicateSwitchOp(panel: Panel, switchId: string): Op | null {
  const source = panel.switches.find((m) => m.id === switchId)
  if (!source) return null
  const { prefix, n } = splitCode(source.code)
  const taken = new Set(panel.switches.map((m) => m.code.toUpperCase()))
  let code = `${source.code}′`
  if (n !== null) {
    let next = n + 1
    while (taken.has(`${prefix}${next}`.toUpperCase())) next += 1
    code = `${prefix}${next}`
  }
  const copy: Switch = {
    ...structuredClone(source),
    id: createId("sw"),
    code,
    things: source.things.map((p) => ({ ...p, id: createId("thing") })),
  }
  return {
    type: "switch.add",
    panelId: panel.id,
    switches: [copy],
    afterId: source.id,
  }
}

export function renumberOps(panel: Panel, prefix: string, start = 1): Op[] {
  const targets = panel.switches.filter(
    (m) => splitCode(m.code).prefix.toUpperCase() === prefix.toUpperCase()
  )
  const temp = targets.map((m) => ({
    type: "switch.update" as const,
    panelId: panel.id,
    switchId: m.id,
    patch: { code: `${m.id}~` },
  }))
  const final = targets.map((m, i) => ({
    type: "switch.update" as const,
    panelId: panel.id,
    switchId: m.id,
    patch: { code: `${prefix}${start + i}` },
  }))
  return [...temp, ...final]
}

export function sortedByCode(switches: Switch[]): Switch[] {
  return switches.toSorted((a, b) => compareCodes(a.code, b.code))
}
