import { feedMarks, slotsUsed } from "@workspace/core"
import type { PanelIndex, PanelSwitch } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { Fragment, useMemo } from "react"
import { FeedMark } from "@/components/feed-mark"
import { ItemLink } from "@/components/item-link"
import { FADED_TILE, RELATED_TILE } from "@/lib/feed-tile"
import { useSite } from "@/lib/site-context"
import { TileText } from "@/components/tile-text"
import { switchName, tileWords } from "@/lib/switch-names"
import { moveFocus } from "./panel-view-keys"

const CELL = cn(
  "flex min-w-0 flex-col rounded-lg border bg-card text-card-foreground transition-[background-color,border-color,box-shadow,color,transform] duration-150 ease-out outline-none",
  RELATED_TILE,
  FADED_TILE,
  "data-[selected=true]:border-primary data-[selected=true]:bg-card data-[selected=true]:shadow-[inset_0_0_0_1px_var(--color-primary)] data-[selected=true]:hover:bg-card"
)

const noMarks: ReadonlyMap<string, string> = new Map()

const SLOT_MIN = "3.75rem"

export function PanelView({
  panel,
  selectedKey = "",
  className = "",
}: {
  panel: PanelIndex
  selectedKey?: string
  className?: string
}) {
  const { index } = useSite()
  const key = selectedKey.toUpperCase()
  const picked = index.byKey.get(key)
  const marks = picked ? feedMarks(picked) : noMarks
  const gridStyle = useMemo(
    () => ({ gridTemplateColumns: `repeat(${panel.cols}, minmax(0, 1fr))` }),
    [panel.cols]
  )
  const widthStyle = useMemo(
    () => ({ minWidth: `calc(${panel.cols} * ${SLOT_MIN})` }),
    [panel.cols]
  )

  return (
    <div
      className={cn(
        "[scrollbar-width:none] overflow-x-auto overscroll-x-contain",
        className
      )}
    >
      <div
        data-panel=""
        className="flex flex-col gap-2 rounded-2xl border bg-muted/40 p-3"
        style={widthStyle}
      >
        {panel.rows.map(({ row, switches }) => (
          <div key={row} className="flex items-stretch gap-2">
            <span
              aria-hidden
              className="flex w-4 shrink-0 items-center justify-center text-xs text-muted-foreground tabular-nums"
            >
              {row}
            </span>
            <div className="grid min-w-0 flex-1 gap-1" style={gridStyle}>
              {switches.map((m) => (
                <Fragment key={m.id}>
                  <Gap slots={m.gap ?? 0} />
                  <SwitchCell
                    sw={m}
                    selected={m.key === key}
                    mark={marks.get(m.id) ?? ""}
                    faded={marks.size > 0 && m.key !== key && !marks.has(m.id)}
                  />
                </Fragment>
              ))}
              <FreeSpace cols={panel.cols} switches={switches} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const NOTE = "flex items-center justify-center text-xs text-muted-foreground"

function Gap({ slots }: { slots: number }) {
  const style = useMemo(() => ({ gridColumn: `span ${slots}` }), [slots])
  if (slots <= 0) return null
  return <div className={NOTE} style={style}>{`${slots} free`}</div>
}

function FreeSpace({
  cols,
  switches,
}: {
  cols: number
  switches: PanelSwitch[]
}) {
  const free = cols - slotsUsed(switches)
  const style = useMemo(() => ({ gridColumn: `span ${free} / -1` }), [free])
  if (free <= 0) return null
  return (
    <div className={NOTE} style={style}>
      {`${free} free`}
    </div>
  )
}

function SwitchFace({ sw: m }: { sw: PanelSwitch }) {
  return (
    <>
      <span className="text-sm font-semibold tracking-tight tabular-nums">
        {m.code}
      </span>
      <span className="hidden text-[11px] leading-snug wrap-anywhere hyphens-auto text-muted-foreground sm:line-clamp-5 sm:in-data-related:line-clamp-3">
        <TileText words={tileWords(m)} />
      </span>
    </>
  )
}

function SwitchCell({
  sw: m,
  selected,
  mark,
  faded,
}: {
  sw: PanelSwitch
  selected: boolean
  mark: string
  faded: boolean
}) {
  const style = useMemo(() => ({ gridColumn: `span ${m.slots}` }), [m.slots])
  const name = switchName(m)
  const dataState = {
    "data-selected": selected,
    "data-related": mark === "" ? null : true,
    "data-faded": faded ? true : null,
  }

  return (
    <ItemLink
      itemKey={m.key}
      title={name}
      aria-label={name === "" ? m.code : `${m.code}, ${name}`}
      aria-current={selected}
      data-switch=""
      onKeyDown={moveFocus}
      data-row={m.row}
      data-col={m.slot}
      className={cn(
        CELL,
        "min-h-14 gap-1 px-1 py-2.5 hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] sm:min-h-31"
      )}
      style={style}
      {...dataState}
    >
      <SwitchFace sw={m} />
      {mark !== "" && <FeedMark text={mark} />}
    </ItemLink>
  )
}
