import { newSwitch } from "./actions"
import { defaultSlots } from "./codes"
import type { Panel, Switch, SwitchType } from "./schema"

export type FillPresets = { main: boolean; rcdEachRow: boolean }

export type SwitchChange = { id: string; type?: SwitchType; slots?: number }

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

export function panelLetter(index: number): string {
  let n = index
  let letter = ""
  do {
    letter = `${alphabet.charAt(n % alphabet.length)}${letter}`
    n = Math.floor(n / alphabet.length) - 1
  } while (n >= 0)
  return letter
}

function made(type: SwitchType, row: number): Switch {
  return newSwitch("", row, { type, slots: defaultSlots(type) })
}

function used(switches: Switch[]): number {
  return switches.reduce((sum, sw) => sum + sw.slots, 0)
}

function fillRow(switches: Switch[], row: number, slotsPerRow: number) {
  while (used(switches) < slotsPerRow) switches.push(made("breaker", row))
  return switches
}

function recoded(panel: Panel, switches: Switch[], letter: string): Panel {
  for (const [i, sw] of switches.entries()) sw.code = `${letter}${i + 1}`
  return { ...panel, switches }
}

export function fillPanel(
  panel: Panel,
  letter: string,
  presets: FillPresets
): Panel {
  const rows = Array.from({ length: panel.rowCount }, (_, i) => {
    const row = i + 1
    const start: Switch[] = []
    if (presets.main && row === 1) start.push(made("main", row))
    if (presets.rcdEachRow) start.push(made("rcd", row))
    while (used(start) > panel.slotsPerRow) start.pop()
    return fillRow(start, row, panel.slotsPerRow)
  })
  return recoded(panel, rows.flat(), letter)
}

function fitRow(row: Switch[], keep: Switch, slotsPerRow: number) {
  for (let i = row.length - 1; i >= 0 && used(row) > slotsPerRow; i--) {
    const sw = row[i]
    if (sw && sw !== keep && sw.type === "breaker") row.splice(i, 1)
  }
  keep.slots = Math.max(1, keep.slots - Math.max(0, used(row) - slotsPerRow))
  return row
}

function reshapeRow(row: Switch[], change: SwitchChange, slotsPerRow: number) {
  const index = row.findIndex((sw) => sw.id === change.id)
  const sw = row[index]
  if (!sw) return row
  const before = sw.slots
  const type = change.type ?? sw.type
  const wanted = change.slots ?? (change.type ? defaultSlots(type) : before)
  sw.type = type
  sw.slots = Math.min(wanted, slotsPerRow)
  const freed = Array.from({ length: before - sw.slots }, () =>
    made("breaker", sw.row)
  )
  row.splice(index + 1, 0, ...freed)
  return fitRow(row, sw, slotsPerRow)
}

export function reshapeSwitch(
  panel: Panel,
  change: SwitchChange,
  letter: string
): Panel {
  const switches = structuredClone(panel.switches)
  const rows = Array.from({ length: panel.rowCount }, (_, i) =>
    reshapeRow(
      switches.filter((sw) => sw.row === i + 1),
      change,
      panel.slotsPerRow
    )
  )
  return recoded(panel, rows.flat(), letter)
}

export function dropSwitch(
  panel: Panel,
  switchId: string,
  letter: string
): Panel {
  const switches = structuredClone(panel.switches)
  return recoded(
    panel,
    switches.filter((sw) => sw.id !== switchId),
    letter
  )
}

export type Preset = keyof FillPresets

const presetTypes: Record<Preset, SwitchType> = {
  main: "main",
  rcdEachRow: "rcd",
}

function presetTarget(row: Switch[], preset: Preset, on: boolean) {
  const start = row[0]?.type === "main" && preset === "rcdEachRow" ? 1 : 0
  const sw = row[start]
  const wanted = presetTypes[preset]
  if (!sw) return null
  if (on) return sw.type === "breaker" ? sw : null
  return sw.type === wanted ? sw : null
}

function fits(row: Switch[], target: Switch, type: SwitchType) {
  const fixed = row.filter((sw) => sw !== target && sw.type !== "breaker")
  return used(fixed) + defaultSlots(type) <= used(row)
}

export function setPreset(
  panel: Panel,
  change: { preset: Preset; on: boolean },
  letter: string
): Panel {
  const { preset, on } = change
  const type: SwitchType = on ? presetTypes[preset] : "breaker"
  let next = panel
  const rows =
    preset === "main"
      ? [1]
      : Array.from({ length: panel.rowCount }, (_, i) => i + 1)
  for (const n of rows) {
    const row = next.switches.filter((sw) => sw.row === n)
    const target = presetTarget(row, preset, on)
    if (target && fits(row, target, type)) {
      next = reshapeSwitch(next, { id: target.id, type }, letter)
    }
  }
  return next
}
