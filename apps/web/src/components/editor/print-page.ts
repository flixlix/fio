import { z } from "zod"

export const printPage = {
  title: "Print and share",
  description: "Labels for the panel and a link for other people.",
}

export const printSearch = { tab: "data" } as const

export const editSearchSchema = z.object({
  tab: z.literal("data").exactOptional(),
  panel: z.string().exactOptional(),
})
