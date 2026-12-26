import { z } from "zod"

import { panelSearchShape } from "@/components/editor/editor-search"

const tabs = [
  "missing",
  "rooms",
  "panel",
  "breakers",
  "network",
  "data",
] as const
export type Tab = (typeof tabs)[number]

export const tabPages: Record<Tab, { title: string; description: string }> = {
  missing: {
    title: "What's missing",
    description: "Breakers and ports that aren't fully written down yet.",
  },
  panel: {
    title: "Panel layout",
    description: "Add switches and say what feeds what.",
  },
  breakers: {
    title: "Breakers",
    description: "Name each breaker and list what it feeds.",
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
    .preprocess((tab) => (tab === "rcd" ? "panel" : tab), z.enum(tabs))
    .exactOptional(),
  ...panelSearchShape,
})
export type EditSearch = z.output<typeof editSearchSchema>
