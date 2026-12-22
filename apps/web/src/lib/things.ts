import type { ThingView } from "@workspace/core"

export function sharedRoom(things: readonly ThingView[]): string {
  const [first] = things
  if (!first) return ""
  return things.every((t) => t.roomId === first.roomId) ? first.room : ""
}
