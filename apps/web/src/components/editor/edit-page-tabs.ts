import { z } from "zod"

const tabs = ["missing", "data"] as const
export type Tab = (typeof tabs)[number]

export const tabPages: Record<Tab, { title: string; description: string }> = {
  missing: {
    title: "What's missing",
    description: "Breakers that aren't fully written down yet.",
  },
  data: {
    title: "Print and share",
    description: "Labels for the panel, links for other people, and a backup.",
  },
}

export const editSearchSchema = z.object({
  tab: z
    .preprocess(
      (tab) => (tab === "rcd" || tab === "breakers" ? "panel" : tab),
      z.enum([...tabs, "panel"])
    )
    .exactOptional(),
  panel: z.string().exactOptional(),
})
