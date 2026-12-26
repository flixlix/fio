import { switchTypes } from "@workspace/core"
import { z } from "zod"

const pixels = z.number()

const switchAnswerSchema = z.object({
  left: pixels.describe("Left edge of the device in the first photo"),
  right: pixels.describe("Right edge of the device in the first photo"),
  slots: z.number().int().describe("How many slots wide the device is"),
  emptySlotsBefore: z
    .number()
    .int()
    .describe(
      "Slots with no device (blank covers or bare rail) between this device and the one to its left, or the start of the row"
    ),
  type: z.enum(switchTypes),
  rating: z
    .string()
    .nullable()
    .describe(
      "The rating printed on the device, such as B16, C20 or 40A 30mA. Null when it can't be read"
    ),
  label: z
    .string()
    .nullable()
    .describe(
      "What a person wrote or printed for this device, word for word. Null when there is none or it can't be read"
    ),
  unsure: z
    .array(z.enum(["width", "label"]))
    .describe(
      "width when the slots or the empty slots before it could be wrong, label when the label could be wrong, unreadable or belong to another device"
    ),
})

const rowAnswerSchema = z.object({
  left: pixels.describe("Where the first slot starts, used or empty"),
  top: pixels,
  right: pixels.describe("Where the last slot ends, used or empty"),
  bottom: pixels,
  slots: z.number().int().describe("Slots in the row, used and empty"),
  switches: z.array(switchAnswerSchema).describe("Left to right"),
})

export const answerSchema = z.object({
  isPanel: z
    .boolean()
    .describe("False when the first photo shows no electrical panel"),
  rows: z.array(rowAnswerSchema).describe("Top to bottom"),
})

export type SwitchAnswer = z.infer<typeof switchAnswerSchema>
export type RowAnswer = z.infer<typeof rowAnswerSchema>
export type Answer = z.infer<typeof answerSchema>
