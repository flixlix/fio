import {
  capitalize,
  findRoomIn,
  guessThingKind,
  newThing,
} from "@workspace/core"
import type { Site, ThingKind } from "@workspace/core"
import { useState } from "react"

import { splitList } from "@/components/editor/fields-text"

export function useThingDraft(startRoom: string | null, site: Site) {
  const [name, setName] = useState("")
  const [kind, setKind] = useState<ThingKind>("socket")
  const [kindTouched, setKindTouched] = useState(false)
  const [roomId, setRoomId] = useState(startRoom)
  const [roomTouched, setRoomTouched] = useState(false)

  const typeName = (value: string) => {
    setName(value)
    if (!kindTouched && value.trim() !== "") setKind(guessThingKind(value))
    const named = roomTouched ? null : findRoomIn(site, value)
    if (named !== null) setRoomId(named.ref.room.id)
  }
  const pickKind = (next: ThingKind) => {
    setKind(next)
    setKindTouched(true)
  }
  const pickRoom = (next: string | null) => {
    setRoomId(next)
    setRoomTouched(true)
  }
  const things = () => {
    const names = splitList(name)
    const guess = names.length > 1 || !kindTouched
    return names.map((n) =>
      newThing(capitalize(n), guess ? guessThingKind(n) : kind, roomId)
    )
  }
  const reset = () => {
    setName("")
    setKindTouched(false)
    setRoomTouched(false)
  }
  return {
    name,
    kind,
    roomId,
    handleRoom: pickRoom,
    typeName,
    handleKind: pickKind,
    things,
    reset,
  }
}
