import type { PanelIndex, PanelSwitch } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"
import type { KeyboardEvent } from "react"

import { ItemLink } from "@/components/item-link"

const CELL = cn(
  "flex min-w-0 flex-col rounded-lg border bg-card text-card-foreground transition-[background-color,border-color,transform] duration-150 ease-out outline-none",
  "data-[related=true]:bg-muted",
  "data-[selected=true]:border-primary data-[selected=true]:bg-card data-[selected=true]:shadow-[inset_0_0_0_1px_var(--color-primary)] data-[selected=true]:hover:bg-card"
)

const SLOT_MIN = "4.25rem"

const NAV_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
])

function highlightSets(panel: PanelIndex, selectedKey: string) {
  const key = selectedKey.toUpperCase()
  const selected = panel.switches.find((m) => m.key === key)
  const related = new Set<string>()
  for (const m of selected?.protects ?? []) related.add(m.key)
  return { selected: selected?.key ?? "", related }
}

function rowOf(el: HTMLElement) {
  return Number(el.dataset["row"])
}

function colOf(el: HTMLElement) {
  return Number(el.dataset["col"])
}

function verticalTarget(all: HTMLElement[], current: HTMLElement, up: boolean) {
  const rows = [...new Set(all.map((el) => rowOf(el)))]
  const target = rows[rows.indexOf(rowOf(current)) + (up ? -1 : 1)]
  const inRow = all.filter((el) => rowOf(el) === target)
  return (
    inRow.findLast((el) => colOf(el) <= colOf(current)) ?? inRow.at(0) ?? null
  )
}

function focusTarget(key: string, all: HTMLElement[], current: HTMLElement) {
  const i = all.indexOf(current)
  if (key === "ArrowLeft") return all.at(Math.max(0, i - 1)) ?? null
  if (key === "ArrowRight") return all[i + 1] ?? null
  if (key === "Home") return all.at(0) ?? null
  if (key === "End") return all.at(-1) ?? null
  return verticalTarget(all, current, key === "ArrowUp")
}

function moveFocus(event: KeyboardEvent<HTMLAnchorElement>) {
  if (!NAV_KEYS.has(event.key)) return
  const current = event.currentTarget
  const root = current.closest("[data-panel]")
  if (!root) return
  const all = [...root.querySelectorAll<HTMLElement>("[data-switch]")]
  const next = focusTarget(event.key, all, current)
  if (!next) return
  event.preventDefault()
  next.focus()
  next.scrollIntoView({ block: "nearest", inline: "nearest" })
}

export function PanelView({
  panel,
  selectedKey = "",
  mini = false,
  className = "",
}: {
  panel: PanelIndex
  selectedKey?: string
  mini?: boolean
  className?: string
}) {
  const { selected, related } = highlightSets(panel, selectedKey)
  const gridStyle = useMemo(
    () => ({ gridTemplateColumns: `repeat(${panel.cols}, minmax(0, 1fr))` }),
    [panel.cols]
  )
  const widthStyle = useMemo(
    () => (mini ? {} : { minWidth: `calc(${panel.cols} * ${SLOT_MIN})` }),
    [panel.cols, mini]
  )

  return (
    <div
      aria-hidden={mini}
      className={cn(
        "[scrollbar-width:none] overflow-x-auto overscroll-x-contain",
        mini && "pointer-events-none",
        className
      )}
    >
      <div
        data-panel=""
        className={cn(
          "flex flex-col",
          mini ? "gap-1" : "gap-2 rounded-2xl border bg-muted/40 p-3"
        )}
        style={widthStyle}
      >
        {panel.rows.map(({ row, switches }) => (
          <div key={row} className="flex items-stretch gap-2">
            {!mini && (
              <span
                aria-hidden
                className="flex w-4 shrink-0 items-center justify-center text-xs text-muted-foreground tabular-nums"
              >
                {row}
              </span>
            )}
            <div
              className={cn("grid min-w-0 flex-1", mini ? "gap-1" : "gap-1.5")}
              style={gridStyle}
            >
              {switches.map((m) => (
                <SwitchCell
                  key={m.id}
                  sw={m}
                  mini={mini}
                  selected={selected === m.key}
                  related={related.has(m.key)}
                />
              ))}
              <FreeSpace cols={panel.cols} switches={switches} mini={mini} />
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
  mini,
}: {
  cols: number
  switches: PanelSwitch[]
  mini: boolean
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
      {!mini && `${free} free`}
    </div>
  )
}

function SwitchFace({ sw: m, mini }: { sw: PanelSwitch; mini: boolean }) {
  return (
    <>
      <span
        className={cn(
          "font-semibold tracking-tight tabular-nums",
          mini ? "text-[11px]" : "text-sm"
        )}
      >
        {m.code}
      </span>
      {!mini && (
        <span className="line-clamp-3 hidden text-[11px] leading-snug hyphens-auto text-muted-foreground in-data-[related=true]:text-foreground/80 sm:block">
          {m.label}
        </span>
      )}
    </>
  )
}

function SwitchCell({
  sw: m,
  mini,
  selected,
  related,
}: {
  sw: PanelSwitch
  mini: boolean
  selected: boolean
  related: boolean
}) {
  const style = useMemo(() => ({ gridColumn: `span ${m.slots}` }), [m.slots])
  const dataState = {
    "data-selected": selected,
    "data-related": related,
  }

  if (mini) {
    return (
      <div
        className={cn(CELL, "h-9 items-center justify-center rounded-md")}
        style={style}
        {...dataState}
      >
        <SwitchFace sw={m} mini />
      </div>
    )
  }

  return (
    <ItemLink
      itemKey={m.key}
      title={m.label}
      aria-label={m.label === "" ? m.code : `${m.code}, ${m.label}`}
      aria-current={selected}
      data-switch=""
      onKeyDown={moveFocus}
      data-row={m.row}
      data-col={m.slot}
      className={cn(
        CELL,
        "min-h-14 gap-1 px-2 py-2.5 hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] sm:min-h-24"
      )}
      style={style}
      {...dataState}
    >
      <SwitchFace sw={m} mini={false} />
    </ItemLink>
  )
}
