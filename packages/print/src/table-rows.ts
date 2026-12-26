import { codesInWords, portInUse } from "@workspace/core"
import type {
  CabinetIndex,
  PanelIndex,
  PanelSwitch,
  ThingView,
} from "@workspace/core"

export type TableRow = {
  key: string
  code: string
  detail: string
  place?: string
  title: string
  lines: string[]
}

function byRoom(things: readonly ThingView[]): string[] {
  const rooms = new Map<string, string[]>()
  for (const thing of things) {
    const room = thing.roomId === null ? "" : thing.room
    rooms.set(room, [...(rooms.get(room) ?? []), thing.name])
  }
  return [...rooms].map(([room, names]) =>
    room === "" ? names.join(", ") : `${room}: ${names.join(", ")}`
  )
}

function cutsInWords(sw: PanelSwitch): string[] {
  if (sw.type === "main") return ["Cuts everything on this panel"]
  if (sw.feeds.length === 0) return []
  return [`Feeds ${codesInWords(sw.feeds)}`]
}

export function switchRows(panel: PanelIndex): TableRow[] {
  return panel.switches.map((sw) => ({
    key: sw.id,
    code: sw.code,
    detail: sw.rating,
    title: sw.label,
    lines: [...cutsInWords(sw), ...byRoom(sw.things)],
  }))
}

export function portRows({ ports }: CabinetIndex): TableRow[] {
  return ports
    .filter((port) => portInUse(port))
    .map((port) => ({
      key: port.key,
      code: String(port.n),
      detail: port.poe ? "PoE" : "",
      place: [port.roomId === null ? "" : port.room, port.jack]
        .filter(Boolean)
        .join(", "),
      title: "",
      lines: port.device === "" ? [] : [port.device],
    }))
}
