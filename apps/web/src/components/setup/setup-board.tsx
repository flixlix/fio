import * as React from "react"
import type { Switch } from "@workspace/core"

import { PanelBoard } from "@/components/editor/panel-board"
import { RISE, riseDelay } from "@/lib/motion"
import type { SetupDraft } from "@/components/setup/use-setup-draft"

const maxKeyWidth = 4
const typed = { animate: false }

function useTileKeys(setup: SetupDraft, editable: boolean) {
  const { reshape, drop } = setup
  return React.useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, sw: Switch) => {
      if (!editable || e.metaKey || e.ctrlKey || e.altKey) return
      const slots = Number(e.key)
      if (slots >= 1 && slots <= maxKeyWidth) {
        reshape({ id: sw.id, slots }, typed)
      } else if (e.key === "Delete" || e.key === "Backspace") drop(sw.id)
      else return
      e.preventDefault()
    },
    [editable, reshape, drop]
  )
}

function useIntroRows(rowCount: number) {
  const [intro, setIntro] = React.useState(true)
  const ended = React.useRef(0)
  const rowClassName = React.useCallback(
    (row: number) => (intro ? `${RISE} ${riseDelay(row - 1)}` : ""),
    [intro]
  )
  const handleAnimationEnd = React.useCallback(
    (e: React.AnimationEvent<HTMLDivElement>) => {
      if (!(e.target instanceof HTMLElement)) return
      if (!Object.hasOwn(e.target.dataset, "panelRow")) return
      ended.current += 1
      if (ended.current >= rowCount) setIntro(false)
    },
    [rowCount]
  )
  return { rowClassName, handleAnimationEnd }
}

export function SetupBoard({
  setup,
  editable,
}: {
  setup: SetupDraft
  editable: boolean
}) {
  const { draft, select, setStep } = setup
  const onTileKeyDown = useTileKeys(setup, editable)
  const onActivate = React.useCallback(
    (sw: Switch) => {
      if (!editable) setStep("fix")
      select(sw.id)
    },
    [editable, select, setStep]
  )
  const intro = useIntroRows(draft.panel.rowCount)
  const count = draft.panel.switches.length
  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      onAnimationEnd={intro.handleAnimationEnd}
    >
      <div className="flex justify-between gap-4 text-sm text-muted-foreground">
        <span>{draft.panel.name}</span>
        <span className="tabular-nums">{count} switches</span>
      </div>
      <PanelBoard
        panel={draft.panel}
        selectedId={draft.selectedId}
        onActivate={onActivate}
        onTileKeyDown={onTileKeyDown}
        rowClassName={intro.rowClassName}
        tileTransitions
        quietCodes
      />
      <p className="hidden text-sm text-muted-foreground pointer-fine:block">
        {editable
          ? "Keys on a selected switch: 1–4 change the width, Delete leaves the slot empty."
          : "Hover a switch to see its code. Codes run left to right; a second panel would use B."}
      </p>
    </div>
  )
}
