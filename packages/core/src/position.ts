import type { PanelIndex, PanelModule } from "./site-types"

export { capitalize } from "./ai-text"

const SMALL_ROWS: Record<number, readonly string[]> = {
  1: ["the row"],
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
}

export function rowPlace(panel: PanelIndex, module: PanelModule): RowPlace {
  const modules = panel.rows.find((r) => r.row === module.row)?.modules ?? []
  return {
    row: module.row,
    rowCount: panel.panel.rowCount,
    index: Math.max(
      0,
      modules.findIndex((m) => m.id === module.id)
    ),
    count: modules.length,
  }
}

export function placeInWords({ index, count }: RowPlace): string {
  if (count <= 1) return "the only switch"
  if (index === 0) return "far left"
  if (index === count - 1) return "far right"
  const fromRight = count - index
  return fromRight < index + 1
    ? `${ordinal(fromRight)} from the right`
    : `${ordinal(index + 1)} from the left`
}

export function positionInWords(
  panel: PanelIndex,
  module: PanelModule
): string {
  const place = rowPlace(panel, module)
  return `${rowInWords(place.row, place.rowCount)}, ${placeInWords(place)}`
}

export function nextTo(
  panel: PanelIndex,
  from: PanelModule,
  to: PanelModule
): string {
  if (from.row !== to.row) return positionInWords(panel, to)
  const a = rowPlace(panel, from).index
  const b = rowPlace(panel, to).index
  const steps = Math.abs(a - b)
  const side = b < a ? "left" : "right"
  if (steps === 1) return `right next to it on the ${side}`
  return `${steps} to the ${side}`
}

function joinWords(parts: readonly string[]): string {
  if (parts.length <= 2) return parts.join(" and ")
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1) ?? ""}`
}

const MAX_NAMED = 3

export function feedsInWords(module: PanelModule): string {
  if (module.label !== "") return module.label
  const names = module.points.map((p) => p.name)
  if (names.length === 0) return ""
  if (names.length <= MAX_NAMED) return joinWords(names)
  const rest = names.length - (MAX_NAMED - 1)
  return joinWords([...names.slice(0, MAX_NAMED - 1), `${rest} more`])
}
