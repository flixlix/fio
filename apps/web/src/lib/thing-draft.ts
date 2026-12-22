import { capitalize, findRoomIn, newThing } from "@workspace/core"
import type { Site, ThingKind } from "@workspace/core"
import { useState } from "react"

import { splitList } from "@/components/editor/fields-text"

export function useThingDraft(startRoom: string | null, site: Site) {
  const [name, setName] = useState("")
  const [kind, setKind] = useState<ThingKind | null>(null)
  const [roomId, setRoomId] = useState(startRoom)
  const [roomTouched, setRoomTouched] = useState(false)

  const typeName = (value: string) => {
    setName(value)
    const named = roomTouched ? null : findRoomIn(site, value)
    if (named !== null) setRoomId(named.ref.room.id)
  }
  const pickRoom = (next: string | null) => {
    setRoomId(next)
    setRoomTouched(true)
  }
  const things = () => {
    if (kind === null) return []
    return splitList(name).map((n) => newThing(capitalize(n), kind, roomId))
  }
  const reset = () => {
    setName("")
    setKind(null)
    setRoomTouched(false)
  }
  const named = name.trim() !== ""
  return {
    name,
    asksKind: named && kind === null,
    ready: named && kind !== null,
    kind,
    roomId,
    handleRoom: pickRoom,
    typeName,
    handleKind: setKind,
    things,
    reset,
  }
}
