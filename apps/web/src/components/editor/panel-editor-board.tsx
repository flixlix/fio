import { addSwitchesOp, letterFor, nextCode } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Kbd } from "@workspace/ui/components/kbd"
import { cssVars } from "@workspace/ui/lib/css-vars"
import { RiAddLine } from "@remixicon/react"
import { FeedMark } from "@/components/feed-mark"
import { useEditor } from "@/lib/editor"
import type { TileWords } from "@/lib/switch-names"
import { PanelBoard } from "./panel-board"
import { useSwitchKeys } from "./panel-editor-hooks"
import { linkOf } from "./use-feed-gestures"
import type { useFeedGestures } from "./use-feed-gestures"
import { useSwitches } from "./use-feeding"
import type { Feeding } from "./use-feeding"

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
  selected: Switch | null
  wordsOf: (sw: Switch) => TileWords
  marks: ReadonlyMap<string, string>
  feeding: Feeding
  gestures: ReturnType<typeof useFeedGestures>
  onSelect: (id: string | null) => void
}

function DragTip({
  gestures,
  selected,
}: Pick<BoardProps, "gestures" | "selected">) {
  const switches = useSwitches()
  const { drag, tip } = gestures
  const code = (id: string) => switches.find((sw) => sw.id === id)?.code ?? ""
  const link = drag && linkOf(drag, selected?.id ?? null)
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

function tileLooks({ selected, marks, feeding, gestures }: BoardProps) {
  const { swept } = gestures
  const removing = feeding.feedsAlready(swept[0] ?? "")
  const fading = marks.size > 0 && feeding.mode === null
  const isSelected = (sw: Switch) => sw.id === selected?.id
  const related = (sw: Switch) => {
    if (!selected || isSelected(sw)) return false
    if (swept.includes(sw.id)) return !removing
    return marks.has(sw.id)
  }
  return {
    related,
    faded: (sw: Switch) => fading && !isSelected(sw) && !related(sw),
    renderTileBadge: (sw: Switch) => {
      const text = marks.get(sw.id) ?? ""
      return text === "" ? null : <FeedMark text={text} />
    },
  }
}

export function Board(props: BoardProps) {
  const { panel, editing, selected, feeding, gestures, onSelect } = props
  const addSwitch = useAddSwitch(panel, onSelect)
  const onKeyDown = useSwitchKeys(panel, onSelect, editing)
  const target = gestures.drag?.target
  const selectedId = selected?.id ?? null
  const activate = (sw: Switch) => {
    if (feeding.mode === null) onSelect(selectedId === sw.id ? null : sw.id)
    else feeding.pick([sw.id])
  }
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
      <div {...gestures.handlers}>
        <PanelBoard
          dense
          wordsOf={props.wordsOf}
          panel={panel}
          selectedId={selectedId}
          dropId={target && "switchId" in target ? target.switchId : null}
          {...tileLooks(props)}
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
