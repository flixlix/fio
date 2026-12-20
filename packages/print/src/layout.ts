import { layoutPanel } from "@workspace/core"
import type { Panel } from "@workspace/core"

export const moduleWidthMm = 17.5
export const stripHeightMm = 14
export const printableWidthMm = 270

export type StripCell = {
  code: string
  label: string
  widthMm: number
}

export type Strip = {
  panelName: string
  row: number
  part: number
  cells: StripCell[]
}

export function mmToPt(mm: number): number {
  const pointsPerInch = 72
  const mmPerInch = 25.4
  return (mm * pointsPerInch) / mmPerInch
}

function splitToWidth(cells: StripCell[]): StripCell[][] {
  const parts: StripCell[][] = []
  let current: StripCell[] = []
  let used = 0
  for (const cell of cells) {
    if (used + cell.widthMm > printableWidthMm && current.length > 0) {
      parts.push(current)
      current = []
      used = 0
    }
    current.push(cell)
    used += cell.widthMm
  }
  if (current.length > 0) parts.push(current)
  return parts
}

export function panelStrips(panel: Panel): Strip[] {
  return layoutPanel(panel).flatMap((row) =>
    splitToWidth(
      row.modules.map((placed) => ({
        code: placed.module.code,
        label: placed.module.label,
        widthMm: placed.span * moduleWidthMm,
      }))
    ).map((cells, index) => ({
      panelName: panel.name,
      row: row.row,
      part: index + 1,
      cells,
    }))
  )
}
