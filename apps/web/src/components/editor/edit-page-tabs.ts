import { z } from "zod"

import { panelSearchShape } from "@/components/editor/editor-search"

export const tabs = [
  "describe",
  "rooms",
  "panel",
  "rcd",
  "circuits",
  "network",
  "data",
] as const
export type Tab = (typeof tabs)[number]

export const tabLabels: Record<Tab, string> = {
  describe: "Describe",
  rooms: "Rooms",
  panel: "Panel",
  rcd: "RCDs",
  circuits: "Circuits",
  network: "Network",
  data: "Data",
}

export const editSearchSchema = z.object({
  tab: z.enum(tabs).exactOptional(),
  ...panelSearchShape,
})
export type EditSearch = z.output<typeof editSearchSchema>
