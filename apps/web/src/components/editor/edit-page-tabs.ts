import { z } from "zod"

import { panelSearchShape } from "@/components/editor/editor-search"

const tabs = [
  "describe",
  "rooms",
  "panel",
  "feeds",
  "breakers",
  "network",
  "data",
] as const
export type Tab = (typeof tabs)[number]

export const tabPages: Record<Tab, { title: string; description: string }> = {
  describe: {
    title: "Describe changes",
    description:
      "Say what changed in plain words. Check the edits before they're saved.",
  },
  panel: {
    title: "Panel layout",
    description: "Add rows and switches, and set their width and rating.",
  },
  breakers: {
    title: "Breakers",
    description: "Name each breaker and list what it feeds.",
  },
  feeds: {
    title: "What feeds what",
    description:
      "Some switches turn off a whole group of others. Say which, if you know.",
  },
  rooms: {
    title: "Rooms and floors",
    description: "The places your breakers and ports reach.",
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
    .preprocess((tab) => (tab === "rcd" ? "feeds" : tab), z.enum(tabs))
    .exactOptional(),
  ...panelSearchShape,
})
export type EditSearch = z.output<typeof editSearchSchema>
