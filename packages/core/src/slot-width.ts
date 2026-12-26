import { layoutPanel } from "./derive"
import { limits } from "./schema"
import type { Panel, Switch } from "./schema"

export const usualSlotWidthMm = 17.5

const thousand = 1000
const ten = 10

export function slotWidthOf(panel: Panel): number {
  return panel.slotWidthMm ?? usualSlotWidthMm
}

export type MeasuredRow = {
  row: number
  slots: number
  first: Switch
  last: Switch
}

export function rowToMeasure(panel: Panel): MeasuredRow | null {
  let widest: MeasuredRow | null = null
  for (const { row, switches, usedSlots } of layoutPanel(panel)) {
    const first = switches[0]?.sw
    const last = switches.at(-1)?.sw
    if (first && last && usedSlots > (widest?.slots ?? 0)) {
      widest = { row, slots: usedSlots, first, last }
    }
  }
  return widest
}

export function rowWidthMm(panel: Panel, slots: number): number {
  return Math.round(slotWidthOf(panel) * slots * ten) / ten
}

export function slotWidthFromRow(widthMm: number, slots: number) {
  const width = Math.round((widthMm / slots) * thousand) / thousand
  return width >= limits.minSlotWidthMm && width <= limits.maxSlotWidthMm
    ? width
    : null
}
