import { z } from "zod"

export const printPage = {
  title: "Print and share",
  description: "Labels for the panel, links for other people, and a backup.",
}

export const printSearch = { tab: "data" } as const

export const editSearchSchema = z.object({
  tab: z.literal("data").exactOptional(),
  panel: z.string().exactOptional(),
})
