import { newSwitch } from "./actions"
import { slotsUsed } from "./derive"
import type { Panel, Switch } from "./schema"

export type SwitchChange = { id: string; slots: number }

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

function made(row: number): Switch {
  return newSwitch("", row, { type: "breaker", slots: 1 })
}

function setGap(sw: Switch, gap: number) {
  if (gap > 0) sw.gap = gap
  else delete sw.gap
}

function recoded(panel: Panel, switches: Switch[], letter: string): Panel {
  for (const [i, sw] of switches.entries()) sw.code = `${letter}${i + 1}`
  return { ...panel, switches }
}

export function fillPanel(panel: Panel, letter: string): Panel {
  const switches = Array.from({ length: panel.rowCount }, (_, i) =>
    Array.from({ length: panel.slotsPerRow }, () => made(i + 1))
  )
  return recoded(panel, switches.flat(), letter)
}

function fitRow(row: Switch[], keep: Switch, slotsPerRow: number) {
  for (const sw of row.slice(row.indexOf(keep) + 1)) {
    const over = Math.max(0, slotsUsed(row) - slotsPerRow)
    setGap(sw, Math.max(0, (sw.gap ?? 0) - over))
  }
  for (let i = row.length - 1; i >= 0 && slotsUsed(row) > slotsPerRow; i--) {
    const sw = row[i]
    if (sw && sw !== keep && sw.slots === 1) row.splice(i, 1)
  }
  keep.slots = Math.max(
    1,
    keep.slots - Math.max(0, slotsUsed(row) - slotsPerRow)
  )
  return row
}

function reshapeRow(row: Switch[], change: SwitchChange, slotsPerRow: number) {
  const index = row.findIndex((sw) => sw.id === change.id)
  const sw = row[index]
  if (!sw) return row
  const before = sw.slots
  sw.slots = Math.min(change.slots, slotsPerRow)
  const freed = Array.from({ length: before - sw.slots }, () => made(sw.row))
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
  const at = switches.findIndex((sw) => sw.id === switchId)
  const [dropped] = at === -1 ? [] : switches.splice(at, 1)
  const next = switches[at]
  if (dropped && next?.row === dropped.row) {
    setGap(next, slotsUsed([dropped]) + (next.gap ?? 0))
  }
  return recoded(panel, switches, letter)
}
