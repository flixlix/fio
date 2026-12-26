import { limits, switchTypes } from "@workspace/core"
import { z } from "zod"

const share = z.number().min(0).max(1)

const switchReadingSchema = z.object({
  slots: z.number().int().min(1).max(limits.slots),
  gap: z.number().int().min(0).max(limits.maxSlotsPerRow),
  type: z.enum(switchTypes),
  rating: z.string().max(limits.rating),
  label: z.string().max(limits.text),
  unsure: z.array(z.enum(["width", "label"])),
  left: share,
  right: share,
})

const rowReadingSchema = z.object({
  left: share,
  top: share,
  right: share,
  bottom: share,
  switches: z.array(switchReadingSchema),
})

export const panelReadingSchema = z.object({
  slotsPerRow: z
    .number()
    .int()
    .min(limits.minSlotsPerRow)
    .max(limits.maxSlotsPerRow),
  rows: z.array(rowReadingSchema).min(1).max(limits.rows),
})

export type SwitchReading = z.infer<typeof switchReadingSchema>
export type RowReading = z.infer<typeof rowReadingSchema>
export type PanelReading = z.infer<typeof panelReadingSchema>
