import { feedsInWords } from "@workspace/core"
import type { PanelSwitch } from "@workspace/core"

export const TYPE_NAMES = {
  breaker: "Breaker",
  rcd: "RCD",
  main: "Main switch",
  other: "Other",
} as const

export function switchName(sw: PanelSwitch) {
  const feeds = feedsInWords(sw)
  if (feeds !== "") return feeds
  return sw.type === "breaker" ? "" : TYPE_NAMES[sw.type]
}
