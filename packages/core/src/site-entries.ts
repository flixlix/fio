import type {
  IndexEntry,
  IndexEntryKind,
  PanelModule,
  PortView,
  RoomView,
} from "./site-types"
import { normalizeText } from "./text"

export type RoomLookup = ReadonlyMap<string, RoomView>

type EntrySource = Omit<IndexEntry, "haystack" | "words"> & { extra: string[] }

const KIND_WORDS: Record<IndexEntryKind, string> = {
  light: "light lights lamp ceiling",
  socket: "socket sockets outlet plug power",
  appliance: "appliance device machine",
  data: "network lan ethernet data port jack patch internet",
}

export function roomField(
  rooms: RoomLookup,
  id: string | null,
  field: "name" | "floor"
) {
  if (id === null) return ""
  return rooms.get(id)?.[field] ?? ""
}

function makeEntry({ extra, ...source }: EntrySource): IndexEntry {
  const haystack = normalizeText(
    [source.room, source.name, KIND_WORDS[source.kind], ...extra]
      .filter((part) => part !== "")
      .join(" ")
  )
  return { ...source, haystack, words: haystack.split(/[^a-z0-9]+/u) }
}

export function pointEntries(modules: PanelModule[], rooms: RoomLookup) {
  return modules
    .filter((m) => m.type === "breaker")
    .flatMap((m) =>
      m.points.map((point) =>
        makeEntry({
          kind: point.kind,
          roomId: point.roomId,
          room: point.room,
          name: point.name,
          module: m,
          port: null,
          extra: [
            roomField(rooms, point.roomId, "floor"),
            m.code,
            m.label,
            m.rating,
          ],
        })
      )
    )
}

export function portEntries(ports: PortView[], rooms: RoomLookup) {
  return ports
    .filter((p) => p.room !== "" || p.jack !== "" || p.device !== "")
    .map((p) =>
      makeEntry({
        kind: "data",
        roomId: p.roomId,
        room: p.room,
        name: p.jack === "" ? "Jack" : p.jack,
        module: null,
        port: p,
        extra: [
          roomField(rooms, p.roomId, "floor"),
          `P${p.n}`,
          p.device,
          p.poe ? "poe" : "",
        ],
      })
    )
}

export function isUnplaced(entry: IndexEntry, rooms: RoomLookup) {
  return entry.roomId === null || !rooms.has(entry.roomId)
}
