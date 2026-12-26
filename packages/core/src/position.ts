import { slotsUsed } from "./derive"
import { codesInWords } from "./feeds"
import { joinWords } from "./join-words"
import type { PanelIndex, PanelSwitch, SiteIndex } from "./site-types"
import { capitalize } from "./text"

export { joinWords } from "./join-words"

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
  startsAtEdge: boolean
  isFull: boolean
}

export function rowPlace(panel: PanelIndex, sw: PanelSwitch): RowPlace {
  const switches = panel.rows.find((r) => r.row === sw.row)?.switches ?? []
  return {
    row: sw.row,
    rowCount: panel.panel.rowCount,
    index: Math.max(
      0,
      switches.findIndex((m) => m.id === sw.id)
    ),
    count: switches.length,
    startsAtEdge: (switches[0]?.gap ?? 0) === 0,
    isFull: slotsUsed(switches) >= panel.panel.slotsPerRow,
  }
}

export function placeInWords(place: RowPlace): string {
  const { index, count, startsAtEdge, isFull } = place
  if (count <= 1 && isFull) return "the only switch"
  if (index === 0 && startsAtEdge) return "far left"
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

export function wayTo(
  index: SiteIndex,
  from: PanelSwitch,
  to: PanelSwitch
): string {
  const panel = index.panels.find((p) => p.panel.id === to.panelId)
  if (!panel) return ""
  if (from.panelId === to.panelId) return nextTo(panel, from, to)
  return `${panel.panel.name}, ${positionInWords(panel, to)}`
}

const MAX_NAMED = 3

export function feedsInWords(sw: PanelSwitch): string {
  if (sw.label !== "") return sw.label
  const names = sw.things.map((p) => p.name)
  if (names.length === 0) {
    return sw.feeds.length === 0 ? "" : `Feeds ${codesInWords(sw.feeds)}`
  }
  if (names.length <= MAX_NAMED) return joinWords(names)
  const rest = names.length - (MAX_NAMED - 1)
  return joinWords([...names.slice(0, MAX_NAMED - 1), `${rest} more`])
}
