import { z } from "zod"

import { panelSearchShape } from "@/components/editor/editor-search"

const tabs = ["missing", "network", "data"] as const
export type Tab = (typeof tabs)[number]

export const tabPages: Record<Tab, { title: string; description: string }> = {
  missing: {
    title: "What's missing",
    description: "Breakers and ports that aren't fully written down yet.",
  },
  network: {
    title: "Network ports",
    description: "Cabinets, ports and what each port connects to.",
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
  ...panelSearchShape,
})
export type EditSearch = z.output<typeof editSearchSchema>
