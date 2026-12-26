import { feedsInWords, whereAndWhat } from "@workspace/core"
import type { PanelSwitch } from "@workspace/core"

const TYPE_NAMES = {
  breaker: "",
  rcd: "RCD",
  main: "Main switch",
  other: "",
} as const

export function typeName(sw: Pick<PanelSwitch, "type">) {
  return TYPE_NAMES[sw.type]
}

export function switchName(sw: PanelSwitch) {
  if (sw.type === "main" && sw.label === "" && sw.things.length === 0) {
    return typeName(sw)
  }
  return feedsInWords(sw) || typeName(sw)
}

export type TileWords = { where: string; what: string }

export function tileWords(sw: PanelSwitch): TileWords {
  if (sw.label !== "" || sw.things.length === 0) {
    return { where: "", what: switchName(sw) }
  }
  return whereAndWhat(sw.things)
}
