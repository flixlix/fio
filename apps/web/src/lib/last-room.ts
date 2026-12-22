const last = { roomId: "" }

export function rememberRoom(roomId: string | null) {
  last.roomId = roomId ?? ""
}

export function lastRoom(known: ReadonlyMap<string, unknown>): string | null {
  return known.has(last.roomId) ? last.roomId : null
}
