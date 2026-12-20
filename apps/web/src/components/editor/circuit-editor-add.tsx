import * as React from "react"
import { guessPointKind, newPoint } from "@workspace/core"
import type { Module, Panel, PointKind } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import { RiAddLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { KindToggle } from "./circuit-editor-point"
import { splitList } from "./fields-text"
import { RoomPicker } from "./room-picker"

function lastRoom(module: Module) {
  return module.points.at(-1)?.roomId ?? null
}

function useDraft(module: Module) {
  const [name, setName] = React.useState("")
  const [kind, setKind] = React.useState<PointKind>("socket")
  const [kindTouched, setKindTouched] = React.useState(false)
  const [roomId, setRoomId] = React.useState<string | null>(() =>
    lastRoom(module)
  )
  const kindFor = (n: string, many: boolean) =>
    many || !kindTouched ? guessPointKind(n) : kind
  const typeName = (value: string) => {
    setName(value)
    if (!kindTouched && value.trim() !== "") setKind(guessPointKind(value))
  }
  const handleKindChange = (k: PointKind) => {
    setKind(k)
    setKindTouched(true)
  }
  const reset = () => {
    setName("")
    setKindTouched(false)
  }
  return {
    name,
    kind,
    roomId,
    handleRoomChange: setRoomId,
    kindFor,
    typeName,
    handleKindChange,
    reset,
  }
}

export function AddPoint({ panel, module }: { panel: Panel; module: Module }) {
  const { run } = useEditor()
  const draft = useDraft(module)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const submit = () => {
    const names = splitList(draft.name)
    if (names.length === 0) return
    const many = names.length > 1
    const points = names.map((n) =>
      newPoint(n, draft.kindFor(n, many), draft.roomId)
    )
    const added = run({
      type: "point.add",
      panelId: panel.id,
      moduleId: module.id,
      points,
    })
    if (added) {
      draft.reset()
      inputRef.current?.focus()
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-2xl border border-dashed p-2",
        "sm:grid sm:grid-cols-[auto_minmax(0,1fr)_11rem_auto] sm:items-center"
      )}
    >
      <div className="flex items-center gap-2 sm:contents">
        <KindToggle value={draft.kind} onChange={draft.handleKindChange} />
        <Input
          ref={inputRef}
          aria-label="New light, socket or appliance"
          placeholder="e.g. Ceiling light, or several: oven, hood"
          value={draft.name}
          enterKeyHint="enter"
          onChange={(e) => {
            draft.typeName(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              submit()
            }
          }}
        />
      </div>
      <div className="flex items-center gap-2 sm:contents">
        <RoomPicker
          value={draft.roomId}
          onChange={draft.handleRoomChange}
          label="Room for new item"
        />
        <Button onClick={submit} disabled={draft.name.trim() === ""}>
          <RiAddLine data-icon="inline-start" />
          Add
        </Button>
      </div>
    </div>
  )
}
