import { limits } from "@workspace/core"
import type { Answer, RowAnswer, SwitchAnswer } from "./answer"
import type { PanelReading, RowReading, SwitchReading } from "./reading"

export type PhotoSize = { width: number; height: number }

const half = 0.5

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function withoutRepeats(switches: SwitchAnswer[]): SwitchAnswer[] {
  const kept: SwitchAnswer[] = []
  for (const sw of switches.toSorted((a, b) => a.left - b.left)) {
    const previous = kept.at(-1)
    const middle = (sw.left + sw.right) * half
    if (sw.right > sw.left && !(previous && middle < previous.right)) {
      kept.push(sw)
    }
  }
  return kept
}

function slotPixels(switches: SwitchAnswer[]): number {
  const widths = switches
    .map((sw) => (sw.right - sw.left) / Math.max(1, sw.slots))
    .toSorted((a, b) => a - b)
  return widths[Math.floor(widths.length / 2)] ?? 0
}

function matchesPhoto(
  sw: SwitchAnswer,
  previousEnd: number,
  slotWidth: number
): boolean {
  return (
    Math.round((sw.right - sw.left) / slotWidth) === sw.slots &&
    Math.round((sw.left - previousEnd) / slotWidth) === sw.emptySlotsBefore
  )
}

function cleanSwitch(
  sw: SwitchAnswer,
  isMeasured: boolean,
  size: PhotoSize
): SwitchReading {
  const unsure = new Set(sw.unsure)
  if (!isMeasured) unsure.add("width")
  return {
    slots: clamp(sw.slots, 1, limits.slots),
    gap: clamp(sw.emptySlotsBefore, 0, limits.maxSlotsPerRow),
    type: sw.type,
    rating: (sw.rating ?? "").trim().slice(0, limits.rating),
    label: (sw.label ?? "").trim().slice(0, limits.text),
    unsure: [...unsure].toSorted(),
    left: clamp(sw.left / size.width, 0, 1),
    right: clamp(sw.right / size.width, 0, 1),
  }
}

function usedSlots(row: Pick<RowReading, "switches">): number {
  return row.switches.reduce((sum, sw) => sum + sw.gap + sw.slots, 0)
}

function cleanRow(row: RowAnswer, size: PhotoSize): RowReading {
  const switches = withoutRepeats(row.switches)
  const slotWidth = slotPixels(switches)
  const cleaned = switches.map((sw, i) => {
    const previousEnd = switches[i - 1]?.right ?? row.left
    return cleanSwitch(sw, matchesPhoto(sw, previousEnd, slotWidth), size)
  })
  while (usedSlots({ switches: cleaned }) > limits.maxSlotsPerRow) cleaned.pop()
  return {
    left: clamp(row.left / size.width, 0, 1),
    top: clamp(row.top / size.height, 0, 1),
    right: clamp(row.right / size.width, 0, 1),
    bottom: clamp(row.bottom / size.height, 0, 1),
    switches: cleaned,
  }
}

export function cleanAnswer(
  answer: Answer,
  size: PhotoSize
): PanelReading | null {
  if (!answer.isPanel) return null
  const rows = answer.rows
    .toSorted((a, b) => a.top - b.top)
    .slice(0, limits.rows)
  const cleaned = rows.map((row) => cleanRow(row, size))
  if (cleaned.every((row) => row.switches.length === 0)) return null
  const widest = Math.max(
    ...rows.map((row) => row.slots),
    ...cleaned.map((row) => usedSlots(row))
  )
  return {
    slotsPerRow: clamp(widest, limits.minSlotsPerRow, limits.maxSlotsPerRow),
    rows: cleaned,
  }
}
