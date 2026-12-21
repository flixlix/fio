import * as React from "react"
import { switchTypeLabels } from "@workspace/core"
import type { Switch, SwitchType } from "@workspace/core"

import { PanelBoard } from "@/components/editor/panel-board"
import { RISE, riseDelay } from "@/lib/motion"
import type { SetupDraft } from "@/components/setup/use-setup-draft"

const typeKeys: Record<string, SwitchType> = {
  b: "breaker",
  r: "rcd",
  m: "main",
  o: "other",
}

const maxKeyWidth = 4
const typed = { animate: false }

export function TypeBadge({ sw }: { sw: Switch }) {
  if (sw.type === "breaker") return null
  return (
    <span className="text-[11px] text-muted-foreground">
      {switchTypeLabels[sw.type]}
    </span>
  )
}

function useTileKeys(setup: SetupDraft, editable: boolean) {
  const { reshape, drop } = setup
  return React.useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, sw: Switch) => {
      if (!editable || e.metaKey || e.ctrlKey || e.altKey) return
      const type = typeKeys[e.key.toLowerCase()]
      const slots = Number(e.key)
      if (type) reshape({ id: sw.id, type }, typed)
      else if (slots >= 1 && slots <= maxKeyWidth) {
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
  const badge = React.useCallback((sw: Switch) => <TypeBadge sw={sw} />, [])
  const intro = useIntroRows(draft.panel.rowCount)
  const count = draft.panel.switches.length
  const last = draft.panel.switches.at(-1)?.code ?? ""
  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      onAnimationEnd={intro.handleAnimationEnd}
    >
      <div className="flex justify-between gap-4 text-sm text-muted-foreground">
        <span>{draft.panel.name}</span>
        <span className="tabular-nums">
          {count} switches{count > 0 && ` · A1–${last}`}
        </span>
      </div>
      <PanelBoard
        panel={draft.panel}
        selectedId={draft.selectedId}
        onActivate={onActivate}
        onTileKeyDown={onTileKeyDown}
        renderTileBadge={badge}
        rowClassName={intro.rowClassName}
        tileTransitions
      />
      <p className="text-sm text-muted-foreground">
        {editable
          ? "Keys on a selected switch: B R M O change the type, 1–4 the width, Delete leaves the slot empty."
          : "Codes run A1, A2… left to right. A second panel would use B."}
      </p>
    </div>
  )
}
