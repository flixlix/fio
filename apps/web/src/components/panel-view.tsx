import type { PanelIndex, PanelModule } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"
import type { KeyboardEvent } from "react"

import { TYPE_BAR } from "@/components/code-tone"
import { ItemLink } from "@/components/item-link"

const CELL = cn(
  "relative flex min-w-0 flex-col border-r bg-card text-card-foreground transition-colors duration-150 outline-none",
  "data-[related=true]:bg-primary/5 data-[related=true]:outline-1 data-[related=true]:-outline-offset-4 data-[related=true]:outline-primary/60 data-[related=true]:outline-dashed",
  "data-[selected=true]:bg-primary/10 data-[selected=true]:shadow-[inset_0_0_0_2px_var(--color-primary)]",
  "data-[dimmed=true]:text-muted-foreground"
)

const UNIT_MIN = "2.75rem"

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
  const selected = panel.modules.find((m) => m.key === key)
  const related = new Set<string>()
  if (selected?.upstream) related.add(selected.upstream.key)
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
  const all = [...root.querySelectorAll<HTMLElement>("[data-module]")]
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
    () => (mini ? {} : { minWidth: `calc(${panel.cols} * ${UNIT_MIN})` }),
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
      <div data-panel="" className="flex flex-col gap-3" style={widthStyle}>
        {panel.rows.map(({ row, modules }) => (
          <div key={row} className="flex flex-col gap-1.5">
            {!mini && (
              <span className="px-1 text-xs font-medium text-muted-foreground">
                Row {row}
              </span>
            )}
            <div
              className="grid overflow-hidden rounded-2xl border bg-card shadow-xs"
              style={gridStyle}
            >
              {modules.map((m) => (
                <ModuleCell
                  key={m.id}
                  module={m}
                  edge={edgeOf(m, panel.cols)}
                  mini={mini}
                  selected={selected === m.key}
                  related={related.has(m.key)}
                  dimmed={
                    mini &&
                    selected !== "" &&
                    selected !== m.key &&
                    !related.has(m.key)
                  }
                />
              ))}
              <FreeSpace cols={panel.cols} modules={modules} mini={mini} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function FreeSpace({
  cols,
  modules,
  mini,
}: {
  cols: number
  modules: PanelModule[]
  mini: boolean
}) {
  const used = modules.reduce((n, m) => n + m.units, 0)
  const free = cols - used
  const style = useMemo(() => ({ gridColumn: `span ${free} / -1` }), [free])
  if (free <= 0) return null
  return (
    <div
      className="flex items-end justify-center bg-muted/50 pb-2 text-xs text-muted-foreground"
      style={style}
    >
      {!mini && `${free} free`}
    </div>
  )
}

function ModuleFace({
  module: m,
  mini,
}: {
  module: PanelModule
  mini: boolean
}) {
  return (
    <>
      <span
        aria-hidden
        className={cn("absolute inset-x-0 top-0 h-[3px]", TYPE_BAR[m.type])}
      />
      <span
        className={cn(
          "font-semibold tracking-tight tabular-nums",
          mini ? "text-[11px]" : "text-sm"
        )}
      >
        {m.code}
      </span>
      {!mini && (
        <span className="line-clamp-3 hidden text-xs leading-snug hyphens-auto text-muted-foreground in-data-[related=true]:text-foreground/80 in-data-[selected=true]:text-foreground/80 sm:block">
          {m.label}
        </span>
      )}
    </>
  )
}

type Edge = "start" | "end" | "both" | "none"

const EDGE: Record<Edge, string> = {
  start: "rounded-l-[calc(var(--radius-2xl)-1px)]",
  end: "rounded-r-[calc(var(--radius-2xl)-1px)]",
  both: "rounded-[calc(var(--radius-2xl)-1px)]",
  none: "",
}

function edgeOf(m: PanelModule, cols: number): Edge {
  const start = m.slot === 1
  const end = m.slot - 1 + m.units >= cols
  if (start && end) return "both"
  if (start) return "start"
  return end ? "end" : "none"
}

function ModuleCell({
  module: m,
  edge,
  mini,
  selected,
  related,
  dimmed,
}: {
  module: PanelModule
  edge: Edge
  mini: boolean
  selected: boolean
  related: boolean
  dimmed: boolean
}) {
  const style = useMemo(() => ({ gridColumn: `span ${m.units}` }), [m.units])
  const dataState = {
    "data-selected": selected,
    "data-related": related,
    "data-dimmed": dimmed,
  }

  if (mini) {
    return (
      <div
        className={cn(CELL, EDGE[edge], "h-12 items-center justify-center")}
        style={style}
        {...dataState}
      >
        <ModuleFace module={m} mini />
      </div>
    )
  }

  return (
    <ItemLink
      itemKey={m.key}
      aria-label={m.label === "" ? m.code : `${m.code}, ${m.label}`}
      aria-current={selected}
      data-module=""
      onKeyDown={moveFocus}
      data-row={m.row}
      data-col={m.slot}
      className={cn(
        CELL,
        EDGE[edge],
        "h-24 gap-1 px-2 pt-3 hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-muted lg:h-28"
      )}
      style={style}
      {...dataState}
    >
      <ModuleFace module={m} mini={false} />
    </ItemLink>
  )
}
