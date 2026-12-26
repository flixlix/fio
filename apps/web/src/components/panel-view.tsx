import { allFedBy } from "@workspace/core"
import type { PanelIndex, PanelSwitch } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"
import { ItemLink } from "@/components/item-link"
import { usePanelPeek } from "@/lib/panel-peek"
import { switchName } from "@/lib/switch-names"
import { moveFocus } from "./panel-view-keys"

const CELL = cn(
  "flex min-w-0 flex-col rounded-lg border bg-card text-card-foreground transition-[background-color,border-color,transform] duration-150 ease-out outline-none",
  "data-[related=true]:bg-muted",
  "data-[selected=true]:border-primary data-[selected=true]:bg-card data-[selected=true]:shadow-[inset_0_0_0_1px_var(--color-primary)] data-[selected=true]:hover:bg-card"
)

const SLOT_MIN = "3.75rem"

function highlightSets(
  panel: PanelIndex,
  selectedKey: string,
  peekedId: string
) {
  const key = selectedKey.toUpperCase()
  const selected = panel.switches.find((m) => m.key === key)
  const pointed = panel.switches.find((m) => m.id === peekedId)
  const related = new Set<string>()
  const source = selected ?? pointed
  if (source) {
    for (const m of allFedBy(source)) related.add(m.key)
  }
  return { selected: selected?.key ?? "", related }
}

export function PanelView({
  panel,
  selectedKey = "",
  className = "",
}: {
  panel: PanelIndex
  selectedKey?: string
  className?: string
}) {
  const { peekedId } = usePanelPeek()
  const { selected, related } = highlightSets(panel, selectedKey, peekedId)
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
                <SwitchCell
                  key={m.id}
                  sw={m}
                  selected={selected === m.key}
                  related={related.has(m.key)}
                />
              ))}
              <FreeSpace cols={panel.cols} switches={switches} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function FreeSpace({
  cols,
  switches,
}: {
  cols: number
  switches: PanelSwitch[]
}) {
  const used = switches.reduce((n, m) => n + m.slots, 0)
  const free = cols - used
  const style = useMemo(() => ({ gridColumn: `span ${free} / -1` }), [free])
  if (free <= 0) return null
  return (
    <div
      className="flex items-center justify-center text-xs text-muted-foreground"
      style={style}
    >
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
      <span className="line-clamp-3 hidden text-[11px] leading-snug wrap-anywhere hyphens-auto text-muted-foreground in-data-[related=true]:text-foreground/80 sm:block">
        {switchName(m)}
      </span>
    </>
  )
}

function SwitchCell({
  sw: m,
  selected,
  related,
}: {
  sw: PanelSwitch
  selected: boolean
  related: boolean
}) {
  const style = useMemo(() => ({ gridColumn: `span ${m.slots}` }), [m.slots])
  const { peek } = usePanelPeek()
  const name = switchName(m)
  const dataState = {
    "data-selected": selected,
    "data-related": related,
  }

  return (
    <ItemLink
      itemKey={m.key}
      title={name}
      aria-label={name === "" ? m.code : `${m.code}, ${name}`}
      aria-current={selected}
      data-switch=""
      onKeyDown={moveFocus}
      onPointerEnter={() => {
        peek(m.id)
      }}
      data-row={m.row}
      data-col={m.slot}
      className={cn(
        CELL,
        "min-h-14 gap-1 px-1 py-2.5 hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] sm:min-h-24"
      )}
      style={style}
      {...dataState}
    >
      <SwitchFace sw={m} />
    </ItemLink>
  )
}
