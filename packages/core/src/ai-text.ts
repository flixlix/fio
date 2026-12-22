import { allRooms } from "./derive"
import type { RoomRef } from "./derive"
import type { Site, ThingKind } from "./schema"

const lightWords =
  /\b(?:lights?|lamps?|ceiling|spots?|spotlights?|led|leds|pendant|chandelier|sconces?|downlights?|lighting)\b/iu
const socketWords =
  /\b(?:sockets?|outlets?|plugs?|receptacles?|power things?)\b/iu
const fillerWords =
  /^(?:the|a|an|all|also|now|then|just|only|still|together|some|two|three|both|its|their|my|our)\s+/iu

export function guessThingKind(text: string): ThingKind {
  if (socketWords.test(text)) return "socket"
  if (lightWords.test(text)) return "light"
  return "appliance"
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function escapeRegExp(s: string): string {
  return s.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)
}

export type RoomMatch = { ref: RoomRef; match: string }

const ROOM_SUFFIX = " room"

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

export function splitClauses(text: string): string[] {
  return text
    .split(/\n+|;|(?<=[a-z0-9)])\.\s+|\.$/iu)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function cleanItem(raw: string): string {
  let s = raw.trim().replaceAll(/^[:=,\s-]+|[.,\s]+$/gu, "")
  while (fillerWords.test(s)) s = s.replace(fillerWords, "")
  return s.trim()
}

export function itemsFrom(text: string): string[] {
  return text
    .split(/,|\band\b|&|\+|\bplus\b|\bwith\b/iu)
    .map((item) => cleanItem(item))
    .filter((s) => s.length > 1)
}
