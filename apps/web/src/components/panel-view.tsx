import type { ModuleType } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"
import type { KeyboardEvent } from "react"

import { ItemLink } from "@/components/item-link"
import type { PanelIndex, PanelModule } from "@/data/site-index"

const LEVER: Record<ModuleType, string> = {
  breaker: "bg-foreground/80",
  rcd: "bg-primary",
  main: "bg-destructive",
  other: "bg-muted-foreground/40",
}

const CELL = cn(
  "relative flex flex-col items-center rounded-xl border bg-card text-card-foreground outline-none",
  "data-[selected=true]:z-10 data-[selected=true]:border-primary data-[selected=true]:ring-3 data-[selected=true]:ring-primary/40",
  "data-[related=true]:border-dashed data-[related=true]:border-primary",
  "data-[dimmed=true]:*:opacity-40"
)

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

  return (
    <div
      aria-hidden={mini}
      className={cn(
        "rounded-3xl bg-muted p-3",
        mini && "pointer-events-none p-2",
        className
      )}
    >
      <div data-panel="" className="flex flex-col gap-3">
        {panel.rows.map(({ row, modules }) => (
          <div key={row} className="flex flex-col gap-1">
            {!mini && (
              <span className="px-1 text-xs text-muted-foreground">
                Row {row}
              </span>
            )}
            <div className="relative grid gap-0.5 sm:gap-1" style={gridStyle}>
              <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-sm bg-border" />
              {modules.map((m) => (
                <ModuleCell
                  key={m.id}
                  module={m}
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
            </div>
          </div>
        ))}
      </div>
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
        className={cn(
          "font-semibold tabular-nums",
          mini ? "text-[10px] sm:text-[11px]" : "text-[11px] sm:text-xs"
        )}
      >
        {m.code}
      </span>
      <span
        className={cn(
          "rounded-sm",
          mini ? "h-4 w-2.5" : "h-6 w-3.5",
          LEVER[m.type]
        )}
      />
      {!mini && (
        <span className="line-clamp-3 hidden text-center text-[11px] leading-tight text-muted-foreground lg:block">
          {m.label}
        </span>
      )}
    </>
  )
}

function ModuleCell({
  module: m,
  mini,
  selected,
  related,
  dimmed,
}: {
  module: PanelModule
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
        className={cn(CELL, "h-12 gap-1 pt-1.5")}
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
        "h-24 gap-2 pt-2 pb-1.5 transition-transform hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] sm:px-1 lg:h-32"
      )}
      style={style}
      {...dataState}
    >
      <ModuleFace module={m} mini={false} />
    </ItemLink>
  )
}
