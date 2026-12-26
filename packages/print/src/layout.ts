import { feedsInWords, slotWidthOf, slotsUsed } from "@workspace/core"
import type { PanelIndex, PanelSwitch } from "@workspace/core"

export const stripHeightMm = 14
const printableWidthMm = 270

export type StripCell = {
  code: string
  label: string
  widthMm: number
}

export type Strip = {
  panelName: string
  row: number
  part: number
  parts: number
  cells: StripCell[]
}

const pointsPerInch = 72
const mmPerInch = 25.4
const roundingMm = 0.01

export function mmToPt(mm: number): number {
  return (mm * pointsPerInch) / mmPerInch
}

export function widthOf(cells: readonly StripCell[]): number {
  return cells.reduce((sum, cell) => sum + cell.widthMm, 0)
}

function splitToWidth(cells: StripCell[]): StripCell[][] {
  const parts: StripCell[][] = []
  let current: StripCell[] = []
  for (const cell of cells) {
    const width = widthOf(current) + cell.widthMm
    if (width > printableWidthMm + roundingMm && current.length > 0) {
      parts.push(current)
      current = []
    }
    current.push(cell)
  }
  if (current.length > 0) parts.push(current)
  return parts
}

function labelOf(sw: PanelSwitch): string {
  const words = feedsInWords(sw)
  if (words !== "") return words
  if (sw.type === "main") return "Main switch"
  return sw.type === "rcd" ? "RCD" : ""
}

function rowCells(
  { panel }: PanelIndex,
  switches: readonly PanelSwitch[]
): StripCell[] {
  const slotMm = slotWidthOf(panel)
  const blank = (slots: number) => ({
    code: "",
    label: "",
    widthMm: slots * slotMm,
  })
  const cells = switches.flatMap((sw) => [
    ...(typeof sw.gap === "number" ? [blank(sw.gap)] : []),
    { code: sw.code, label: labelOf(sw), widthMm: sw.slots * slotMm },
  ])
  const rowMm = panel.slotsPerRow * slotMm
  const free = panel.slotsPerRow - slotsUsed(switches)
  return free > 0 && rowMm <= printableWidthMm + roundingMm
    ? [...cells, blank(free)]
    : cells
}

export function panelStrips(index: PanelIndex): Strip[] {
  return index.rows
    .filter((row) => row.switches.length > 0)
    .flatMap(({ row, switches }) =>
      splitToWidth(rowCells(index, switches)).map((cells, i, all) => ({
        panelName: index.panel.name,
        row,
        part: i + 1,
        parts: all.length,
        cells,
      }))
    )
}
