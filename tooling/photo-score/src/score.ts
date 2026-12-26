import { limits, switchTypes } from "@workspace/core"
import type { PanelReading, SwitchReading } from "@workspace/photo"
import { z } from "zod"

const expectedSwitchSchema = z.object({
  slots: z.number().int().min(1).max(limits.slots),
  gap: z.number().int().min(0).default(0),
  type: z.enum(switchTypes).default("breaker"),
  rating: z.string().default(""),
  label: z.string().default(""),
})

export const expectedSchema = z.object({
  slotsPerRow: z.number().int(),
  rows: z.array(z.array(expectedSwitchSchema)),
})

export type Expected = z.infer<typeof expectedSchema>
type ExpectedSwitch = z.infer<typeof expectedSwitchSchema>
type Tally = { right: number; of: number }
type Pair = { want: ExpectedSwitch; got: SwitchReading | undefined }

export type Score = Map<string, Tally>

function plain(text = ""): string {
  return text.trim().toLowerCase().replaceAll(/\s+/gu, " ")
}

function count(pairs: Pair[], test: (pair: Pair) => boolean): Tally {
  return { right: pairs.filter((pair) => test(pair)).length, of: pairs.length }
}

function isLabelWrong({ want, got }: Pair): boolean {
  const label = plain(got?.label)
  return label !== "" && label !== plain(want.label)
}

function isWrongUnmarked(pair: Pair): boolean {
  const { want, got } = pair
  const unsure = got?.unsure ?? []
  const isWidthWrong = got?.slots !== want.slots || got.gap !== want.gap
  return (
    (isWidthWrong && !unsure.includes("width")) ||
    (isLabelWrong(pair) && !unsure.includes("label"))
  )
}

export function scoreReading(expected: Expected, reading: PanelReading): Score {
  const pairs = expected.rows.flatMap((row, r) =>
    row.map((want, i) => ({ want, got: reading.rows[r]?.switches[i] }))
  )
  const fullRows = expected.rows.filter(
    (row, r) => row.length === reading.rows[r]?.switches.length
  )
  const isRowCountRight = reading.rows.length === expected.rows.length
  const isRowWidthRight = reading.slotsPerRow === expected.slotsPerRow
  return new Map([
    ["rows", { right: Number(isRowCountRight), of: 1 }],
    ["slots per row", { right: Number(isRowWidthRight), of: 1 }],
    ["switches in a row", { right: fullRows.length, of: expected.rows.length }],
    ["widths", count(pairs, ({ want, got }) => want.slots === got?.slots)],
    ["gaps", count(pairs, ({ want, got }) => want.gap === got?.gap)],
    ["types", count(pairs, ({ want, got }) => want.type === got?.type)],
    [
      "ratings",
      count(
        pairs.filter(({ want }) => want.rating !== ""),
        ({ want, got }) => plain(want.rating) === plain(got?.rating)
      ),
    ],
    [
      "labels",
      count(
        pairs.filter(({ want }) => want.label !== ""),
        ({ want, got }) => plain(want.label) === plain(got?.label)
      ),
    ],
    ["wrong labels", count(pairs, isLabelWrong)],
    ["wrong and not marked", count(pairs, isWrongUnmarked)],
  ])
}
