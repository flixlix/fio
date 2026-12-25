import {
  capitalize,
  portInUse,
  positionInWords,
  protectsRange,
} from "@workspace/core"
import type {
  CabinetIndex,
  PanelIndex,
  PanelSwitch,
  ThingView,
} from "@workspace/core"

export type TableRow = {
  key: string
  cells: [string, string, string]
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

function cutsInWords(panel: PanelIndex, sw: PanelSwitch): string[] {
  if (sw.type === "main") return ["Cuts everything on this panel"]
  if (sw.type !== "rcd" || sw.protects.length === 0) return []
  return [`Cuts ${protectsRange(sw, panel)} together`]
}

export function switchRows(panel: PanelIndex): TableRow[] {
  return panel.switches.map((sw) => ({
    key: sw.id,
    cells: [sw.code, sw.rating, capitalize(positionInWords(panel, sw))],
    title: sw.label,
    lines: [...cutsInWords(panel, sw), ...byRoom(sw.things)],
  }))
}

export function portRows({ ports }: CabinetIndex): TableRow[] {
  return ports
    .filter((port) => portInUse(port))
    .map((port) => ({
      key: port.key,
      cells: [
        String(port.n),
        port.poe ? "PoE" : "",
        [port.roomId === null ? "" : port.room, port.jack]
          .filter(Boolean)
          .join(", "),
      ],
      title: "",
      lines: port.device === "" ? [] : [port.device],
    }))
}
