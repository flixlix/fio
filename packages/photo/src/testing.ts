import type { Answer, RowAnswer, SwitchAnswer } from "./answer"

const slotPixels = 100
const rowPixels = 300

export const photoSize = { width: 2000, height: 1500 }

export function device(
  slot: number,
  slots: number,
  fields: Partial<SwitchAnswer> = {}
): SwitchAnswer {
  return {
    left: slot * slotPixels,
    right: (slot + slots) * slotPixels,
    slots,
    emptySlotsBefore: 0,
    type: "breaker",
    rating: null,
    label: null,
    unsure: [],
    ...fields,
  }
}

export function railRow(
  index: number,
  switches: SwitchAnswer[],
  slots = 12
): RowAnswer {
  return {
    left: 0,
    top: index * rowPixels,
    right: slots * slotPixels,
    bottom: (index + 1) * rowPixels,
    slots,
    switches,
  }
}

export function panelAnswer(rows: RowAnswer[]): Answer {
  return { isPanel: true, rows }
}
