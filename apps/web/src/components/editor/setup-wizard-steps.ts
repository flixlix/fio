import { z } from "zod"

import { panelSearchShape } from "@/components/editor/editor-search"

export const steps = [
  "site",
  "panel",
  "rcd",
  "circuits",
  "network",
  "review",
] as const
export type Step = (typeof steps)[number]

export const setupSearchSchema = z.object({
  step: z.enum(steps).exactOptional(),
  ...panelSearchShape,
})
export type SetupSearch = z.output<typeof setupSearchSchema>

export const stepInfo: Record<
  Step,
  { short: string; title: string; description: string }
> = {
  site: {
    short: "Home",
    title: "Name your home",
    description:
      "Give it a name and list the floors and rooms. Rooms are what people search for later.",
  },
  panel: {
    short: "Panel",
    title: "Copy the panel layout",
    description:
      "Go row by row, left to right. Type the codes printed on the panel, like Q1 FI1 F1-F6, and press Enter. You can fix types, widths and order afterwards.",
  },
  rcd: {
    short: "RCDs",
    title: "Which breakers sit behind which RCD?",
    description:
      "An RCD trips a whole group of breakers. Knowing the groups helps when power goes out in several rooms at once.",
  },
  circuits: {
    short: "Circuits",
    title: "What does each breaker feed?",
    description:
      "Add the lights, sockets and appliances on each breaker. Type a few words and let fio fill it in, or add them one by one.",
  },
  network: {
    short: "Network",
    title: "Where does each patch port lead?",
    description:
      "Tap a port and pick the room and device. Skip this if you have no network cabinet.",
  },
  review: {
    short: "Review",
    title: "Your map is ready",
    description:
      "Here's what's filled in and what's still missing. You can keep editing any time.",
  },
}
