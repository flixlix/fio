import { limits, switchTypes } from "@workspace/core"
import type { PanelReading, SwitchReading } from "@workspace/photo"
import { z } from "zod"

const wordsSchema = z
  .union([z.string(), z.array(z.string()).min(1)])
  .default("")
  .transform((words) => [words].flat())

const expectedSwitchSchema = z.object({
  slots: z.number().int().min(1).max(limits.slots),
  gap: z.number().int().min(0).default(0),
  type: z.enum(switchTypes).default("breaker"),
  rating: wordsSchema,
  label: wordsSchema,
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
  return text
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")
    .toLowerCase()
    .replaceAll(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
}

function matches(want: string[], got = ""): boolean {
  return want.some((words) => plain(words) === plain(got))
}

function isWritten(words: string[]): boolean {
  return words.some((text) => plain(text) !== "")
}

function count(pairs: Pair[], test: (pair: Pair) => boolean): Tally {
  return { right: pairs.filter((pair) => test(pair)).length, of: pairs.length }
}

function isLabelWrong({ want, got }: Pair): boolean {
  return plain(got?.label) !== "" && !matches(want.label, got?.label)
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
        pairs.filter(({ want }) => isWritten(want.rating)),
        ({ want, got }) => matches(want.rating, got?.rating)
      ),
    ],
    [
      "labels",
      count(
        pairs.filter(({ want }) => isWritten(want.label)),
        ({ want, got }) => matches(want.label, got?.label)
      ),
    ],
    ["wrong labels", count(pairs, isLabelWrong)],
    ["wrong and not marked", count(pairs, isWrongUnmarked)],
  ])
}
