import { capitalize } from "./ai-text"
import type { PanelIndex, PanelSwitch } from "./site-types"

export { capitalize } from "./ai-text"

const SMALL_ROWS: Record<number, readonly string[]> = {
  1: [""],
  2: ["top row", "bottom row"],
  3: ["top row", "middle row", "bottom row"],
}

const HUNDRED = 100
const TEN = 10
const TEENS = new Set(["11", "12", "13"])
const SUFFIXES = ["th", "st", "nd", "rd"]

export function ordinal(n: number): string {
  if (TEENS.has(String(n % HUNDRED))) return `${n}th`
  return `${n}${SUFFIXES[n % TEN] ?? "th"}`
}

export function rowInWords(row: number, rowCount: number): string {
  const named = SMALL_ROWS[rowCount]?.[row - 1]
  return named ?? `row ${row} of ${rowCount}`
}

export type RowPlace = {
  row: number
  rowCount: number
  index: number
  count: number
  isFull: boolean
}

export function rowPlace(panel: PanelIndex, sw: PanelSwitch): RowPlace {
  const switches = panel.rows.find((r) => r.row === sw.row)?.switches ?? []
  const used = switches.reduce((sum, m) => sum + m.slots, 0)
  return {
    row: sw.row,
    rowCount: panel.panel.rowCount,
    index: Math.max(
      0,
      switches.findIndex((m) => m.id === sw.id)
    ),
    count: switches.length,
    isFull: used >= panel.panel.slotsPerRow,
  }
}

export function placeInWords({ index, count, isFull }: RowPlace): string {
  if (count <= 1 && isFull) return "the only switch"
  if (index === 0) return "far left"
  if (!isFull) return `${ordinal(index + 1)} from the left`
  if (index === count - 1) return "far right"
  const fromRight = count - index
  return fromRight < index + 1
    ? `${ordinal(fromRight)} from the right`
    : `${ordinal(index + 1)} from the left`
}

export function positionInWords(panel: PanelIndex, sw: PanelSwitch): string {
  const place = rowPlace(panel, sw)
  return [rowInWords(place.row, place.rowCount), placeInWords(place)]
    .filter((part) => part !== "")
    .join(", ")
}

export function positionSentence(
  panel: PanelIndex,
  sw: PanelSwitch,
  panelCount: number
): string {
  const where = positionInWords(panel, sw)
  return panelCount > 1
    ? `${panel.panel.name}, ${where}.`
    : `${capitalize(where)}.`
}

export function nextTo(
  panel: PanelIndex,
  from: PanelSwitch,
  to: PanelSwitch
): string {
  if (from.row !== to.row) return positionInWords(panel, to)
  const a = rowPlace(panel, from).index
  const b = rowPlace(panel, to).index
  const steps = Math.abs(a - b)
  const side = b < a ? "left" : "right"
  if (steps === 1) return `right next to it on the ${side}`
  return `${steps} to the ${side}`
}

export function joinWords(parts: readonly string[], last = "and"): string {
  if (parts.length <= 2) return parts.join(` ${last} `)
  return `${parts.slice(0, -1).join(", ")} ${last} ${parts.at(-1) ?? ""}`
}

const MAX_NAMED = 3

export function feedsInWords(sw: PanelSwitch): string {
  if (sw.label !== "") return sw.label
  const names = sw.things.map((p) => p.name)
  if (names.length === 0) return ""
  if (names.length <= MAX_NAMED) return joinWords(names)
  const rest = names.length - (MAX_NAMED - 1)
  return joinWords([...names.slice(0, MAX_NAMED - 1), `${rest} more`])
}
