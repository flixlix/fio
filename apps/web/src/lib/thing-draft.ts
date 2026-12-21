import { capitalize, guessThingKind, newThing } from "@workspace/core"
import type { ThingKind } from "@workspace/core"
import { useState } from "react"

import { splitList } from "@/components/editor/fields-text"

export function useThingDraft(startRoom: string | null) {
  const [name, setName] = useState("")
  const [kind, setKind] = useState<ThingKind>("socket")
  const [kindTouched, setKindTouched] = useState(false)
  const [roomId, setRoomId] = useState(startRoom)

  const typeName = (value: string) => {
    setName(value)
    if (!kindTouched && value.trim() !== "") setKind(guessThingKind(value))
  }
  const pickKind = (next: ThingKind) => {
    setKind(next)
    setKindTouched(true)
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
  }
  return {
    name,
    kind,
    roomId,
    handleRoom: setRoomId,
    typeName,
    handleKind: pickKind,
    things,
    reset,
  }
}
