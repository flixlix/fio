import type * as React from "react"
import {
  addSwitchesOp,
  feedLinks,
  getsPowerFrom,
  letterFor,
  nextCode,
} from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Kbd } from "@workspace/ui/components/kbd"
import { cssVars } from "@workspace/ui/lib/css-vars"
import { RiAddLine } from "@remixicon/react"
import { useEditor } from "@/lib/editor"
import { PanelBoard } from "./panel-board"
import { useSwitchKeys } from "./panel-editor-hooks"
import { linkOf } from "./use-feed-gestures"
import type { useFeedGestures } from "./use-feed-gestures"
import { useSwitches } from "./use-feeding"
import type { Feeding } from "./use-feeding"
import { switchUnder } from "./use-press"

function KeyboardHints() {
  return (
    <p className="hidden flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground md:flex [&_kbd]:text-foreground/80">
      <span>
        <Kbd>←</Kbd> <Kbd>→</Kbd> move focus
      </span>
      <span>
        <Kbd>Alt</Kbd> + arrows reorder or change row
      </span>
      <span>
        <Kbd>D</Kbd> duplicate
      </span>
      <span>
        <Kbd>Del</Kbd> delete
      </span>
      <span>
        <Kbd>Ctrl</Kbd> <Kbd>Z</Kbd> undo
      </span>
    </p>
  )
}

function RowButtons({ panel }: { panel: Panel }) {
  const { run } = useEditor()
  const lastRowEmpty =
    panel.rowCount > 1 && !panel.switches.some((m) => m.row === panel.rowCount)
  const setRows = (rowCount: number) => {
    run({ type: "panel.update", panelId: panel.id, patch: { rowCount } })
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() => {
          setRows(panel.rowCount + 1)
        }}
      >
        <RiAddLine data-icon="inline-start" />
        Add row
      </Button>
      {lastRowEmpty && (
        <Button
          variant="ghost"
          onClick={() => {
            setRows(panel.rowCount - 1)
          }}
        >
          Remove empty row {panel.rowCount}
        </Button>
      )}
    </div>
  )
}

type BoardProps = {
  panel: Panel
  editing: boolean
  pinnedId: string | null
  shown: Switch | null
  feeding: Feeding
  gestures: ReturnType<typeof useFeedGestures>
  onSelect: (id: string | null) => void
  onPeek: (id: string) => void
}

function DragTip({ gestures, shown }: Pick<BoardProps, "gestures" | "shown">) {
  const switches = useSwitches()
  const { drag, tip } = gestures
  const code = (id: string) => switches.find((sw) => sw.id === id)?.code ?? ""
  const link = drag && linkOf(drag, shown?.id ?? null)
  return (
    <div
      ref={tip}
      aria-hidden
      hidden={drag === null}
      className="pointer-events-none fixed top-(--y) left-(--x) z-50 mt-4 ml-4 rounded-full bg-foreground px-3 py-1 text-sm font-medium whitespace-nowrap text-background"
    >
      {link
        ? `${code(link.fedId)} fed by ${code(link.feederId)}`
        : code(drag?.id ?? "")}
    </div>
  )
}

function MoveMark({ gestures }: Pick<BoardProps, "gestures">) {
  const target = gestures.drag?.target
  if (!target || !("place" in target)) return null
  const { x, y, height } = target.place.mark
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed top-(--y) left-(--x) z-40 -ml-1 h-(--h) w-1 rounded-full bg-primary"
      style={cssVars({
        "--x": `${x}px`,
        "--y": `${y}px`,
        "--h": `${height}px`,
      })}
    />
  )
}

function useAddSwitch(panel: Panel, onSelect: BoardProps["onSelect"]) {
  const { site, run } = useEditor()
  return (row: number) => {
    const code = nextCode(
      panel.switches.map((sw) => sw.code),
      letterFor(site.panels, panel)
    )
    const { op, added } = addSwitchesOp(panel, [code], { row })
    if (run(op, { undoLabel: `Added ${code}` })) onSelect(added[0]?.id ?? null)
  }
}

function useRelated({ shown, feeding, gestures }: BoardProps) {
  const { site } = useEditor()
  const links = feedLinks(site)
  const { swept } = gestures
  const removing = feeding.feedsAlready(swept[0] ?? "")
  return (sw: Switch) => {
    if (!shown || sw.id === shown.id) return false
    if (swept.includes(sw.id)) return !removing
    return getsPowerFrom(links, sw.id, shown.id)
  }
}

function tileActions(props: BoardProps) {
  const { pinnedId, feeding, gestures, onSelect, onPeek } = props
  const activate = (sw: Switch) => {
    if (feeding.mode === null) onSelect(pinnedId === sw.id ? null : sw.id)
    else feeding.pick([sw.id])
  }
  const peekAt = (event: React.PointerEvent) => {
    if (event.pointerType === "touch" || gestures.drag) return
    const id = event.target instanceof Element ? switchUnder(event.target) : ""
    if (id !== "") onPeek(id)
  }
  return { activate, peekAt }
}

export function Board(props: BoardProps) {
  const { panel, editing, pinnedId, gestures, onSelect } = props
  const addSwitch = useAddSwitch(panel, onSelect)
  const onKeyDown = useSwitchKeys(panel, onSelect, editing)
  const related = useRelated(props)
  const target = gestures.drag?.target
  const { activate, peekAt } = tileActions(props)
  const addButton = (row: number, free: number) => (
    <Button
      variant="outline"
      aria-label={`Add a switch to row ${row}`}
      className="h-auto flex-1 rounded-lg border-dashed bg-transparent text-primary"
      onClick={() => {
        addSwitch(row)
      }}
    >
      {free > 1 ? "+ Add switch" : "+"}
    </Button>
  )
  return (
    <div className="flex flex-col gap-3">
      <div {...gestures.handlers} onPointerOver={peekAt}>
        <PanelBoard
          dense
          panel={panel}
          selectedId={pinnedId}
          dropId={target && "switchId" in target ? target.switchId : null}
          related={related}
          onActivate={activate}
          onTileKeyDown={onKeyDown}
          {...(editing && { renderFree: addButton })}
        />
      </div>
      <DragTip {...props} />
      <MoveMark gestures={gestures} />
      {editing && (
        <>
          <RowButtons panel={panel} />
          <KeyboardHints />
        </>
      )}
    </div>
  )
}
