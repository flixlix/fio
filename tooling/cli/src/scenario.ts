import {
  SCHEMA_VERSION,
  expandCodes,
  newSwitch,
  parseSite,
} from "@workspace/core"
import type {
  Cabinet,
  Floor,
  Panel,
  Site,
  Switch,
  Thing,
} from "@workspace/core"
import { parse as parseYaml } from "yaml"

import { invalid } from "./errors"
import { scenarioSchema } from "./scenario-schema"
import type {
  CabinetSpec,
  FloorSpec,
  PanelSpec,
  Scenario,
  SwitchObject,
  SwitchSpec,
} from "./scenario-schema"

type Context = {
  ids: Set<string>
  rooms: Map<string, string>
  errors: string[]
}

type Pending = { sw: Switch; rcd: string | null }

const defaultUpdatedAt = "2026-01-01T00:00:00.000Z"

function slug(text: string) {
  const value = text
    .normalize("NFKD")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "")
  return value === "" ? "x" : value
}

function claim(context: Context, explicit: string | null, base: string) {
  if (explicit !== null) {
    if (context.ids.has(explicit)) {
      context.errors.push(`Duplicate id ${explicit}`)
    }
    context.ids.add(explicit)
    return explicit
  }
  let id = base
  for (let n = 2; context.ids.has(id); n += 1) id = `${base}-${String(n)}`
  context.ids.add(id)
  return id
}

function roomRef(context: Context, room: string | null, where: string) {
  if (room === null) return null
  const id = context.rooms.get(room.trim().toLowerCase())
  if (typeof id === "string") return id
  const known = [...context.rooms.keys()].join(", ")
  context.errors.push(`${where}: unknown room "${room}" (known: ${known})`)
  return null
}

function buildFloor(context: Context, spec: FloorSpec): Floor {
  const rooms = spec.rooms.map((room) => {
    const value = typeof room === "string" ? { id: null, name: room } : room
    const id = claim(context, value.id ?? null, `room_${slug(value.name)}`)
    context.rooms.set(value.name.trim().toLowerCase(), id)
    return { id, name: value.name }
  })
  return {
    id: claim(context, spec.id ?? null, `floor_${slug(spec.name)}`),
    name: spec.name,
    rooms,
  }
}

function switchThings(context: Context, spec: SwitchObject): Thing[] {
  return spec.things.map((thing) => ({
    id: claim(
      context,
      thing.id ?? null,
      `thing_${slug(`${spec.code} ${thing.name}`)}`
    ),
    name: thing.name,
    kind: thing.kind,
    roomId: roomRef(
      context,
      thing.room ?? null,
      `${spec.code} · ${thing.name}`
    ),
  }))
}

function switchOverrides(spec: SwitchObject) {
  const overrides: Partial<Omit<Switch, "id">> = {}
  if (spec.type) overrides.type = spec.type
  if (typeof spec.rating === "string") overrides.rating = spec.rating
  if (typeof spec.label === "string") overrides.label = spec.label
  if (typeof spec.slots === "number") overrides.slots = spec.slots
  return overrides
}

function buildSwitch(
  context: Context,
  spec: SwitchObject,
  row: number
): Pending {
  const base = newSwitch(spec.code, row, switchOverrides(spec))
  const sw: Switch = {
    ...base,
    id: claim(context, spec.id ?? null, `sw_${slug(spec.code)}`),
    things: switchThings(context, spec),
  }
  return { sw, rcd: spec.rcd ?? null }
}

function expandSpec(spec: SwitchSpec): SwitchObject[] {
  if (typeof spec !== "string") return [spec]
  return expandCodes(spec).map((code) => ({ code, things: [] }))
}

function linkRcds(context: Context, pending: Pending[]) {
  const byCode = new Map(pending.map((p) => [p.sw.code.toUpperCase(), p.sw]))
  for (const { sw, rcd } of pending) {
    if (rcd === null) continue
    const target = byCode.get(rcd.trim().toUpperCase())
    if (target?.type === "rcd") {
      sw.rcdId = target.id
    } else {
      context.errors.push(`${sw.code}: "${rcd}" is not an RCD in this panel`)
    }
  }
}

function buildPanel(context: Context, spec: PanelSpec): Panel {
  const pending = spec.rows.flatMap((row, index) =>
    row
      .flatMap((entry) => expandSpec(entry))
      .map((m) => buildSwitch(context, m, index + 1))
  )
  linkRcds(context, pending)
  return {
    id: claim(context, spec.id ?? null, `panel_${slug(spec.name)}`),
    name: spec.name,
    roomId: roomRef(context, spec.room ?? null, spec.name),
    rowCount: spec.rows.length,
    slotsPerRow: spec.slotsPerRow,
    switches: pending.map((p) => p.sw),
  }
}

function buildCabinet(context: Context, spec: CabinetSpec): Cabinet {
  return {
    id: claim(context, spec.id ?? null, `cab_${slug(spec.name)}`),
    name: spec.name,
    roomId: roomRef(context, spec.room ?? null, spec.name),
    portCount: spec.portCount,
    ports: spec.ports.map((port) => ({
      n: port.n,
      roomId: roomRef(context, port.room ?? null, `Port ${String(port.n)}`),
      jack: port.jack,
      device: port.device,
      poe: port.poe,
    })),
  }
}

export function buildScenario(scenario: Scenario): Site {
  const context: Context = { ids: new Set(), rooms: new Map(), errors: [] }
  const floors = scenario.floors.map((floor) => buildFloor(context, floor))
  const site = {
    schemaVersion: SCHEMA_VERSION,
    id: claim(context, scenario.id ?? null, `site_${slug(scenario.name)}`),
    name: scenario.name,
    version: 0,
    updatedAt: scenario.updatedAt ?? defaultUpdatedAt,
    floors,
    panels: scenario.panels.map((panel) => buildPanel(context, panel)),
    cabinets: scenario.cabinets.map((cabinet) =>
      buildCabinet(context, cabinet)
    ),
  }
  if (context.errors.length > 0) {
    throw invalid(
      "The scenario does not describe a valid site.",
      context.errors
    )
  }
  return parseSite(site)
}

function parseText(text: string): unknown {
  try {
    return parseYaml(text)
  } catch (error) {
    throw invalid("The scenario is not valid JSON or YAML.", [String(error)])
  }
}

export function loadScenario(text: string): Site {
  const result = scenarioSchema.safeParse(parseText(text))
  if (!result.success) {
    throw invalid(
      "The scenario does not match the scenario format.",
      result.error.issues.map(
        (i) => `${i.path.join(".") || "scenario"}: ${i.message}`
      )
    )
  }
  return buildScenario(result.data)
}
