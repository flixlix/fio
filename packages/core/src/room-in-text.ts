import { allRooms } from "./derive"
import type { RoomRef } from "./derive"
import type { Site } from "./schema"

type RoomMatch = { ref: RoomRef; match: string }

const ROOM_SUFFIX = " room"

function escapeRegExp(s: string): string {
  return s.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)
}

function roomPattern(name: string): RegExp {
  const lower = name.toLowerCase()
  const base = escapeRegExp(lower).replaceAll("'", "['’]?")
  const short = lower.endsWith(ROOM_SUFFIX)
    ? `|${escapeRegExp(lower.slice(0, -ROOM_SUFFIX.length))}`
    : ""
  return new RegExp(`\\b(?:${base}${short})(?:['’]s)?\\b`, "iu")
}

export function findRoomIn(site: Site, text: string): RoomMatch | null {
  let best: RoomMatch | null = null
  for (const ref of allRooms(site)) {
    const m = roomPattern(ref.room.name).exec(text)
    if (m && (best === null || m[0].length > best.match.length)) {
      best = { ref, match: m[0] }
    }
  }
  return best
}
