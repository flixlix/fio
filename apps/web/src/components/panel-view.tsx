import type { KeyboardEvent } from "react"
import { cn } from "@workspace/ui/lib/utils"

import { ItemLink } from "@/components/item-link"
import type { ModuleType } from "@workspace/core"

import type { PanelIndex, PanelModule } from "@/data/site-index"

const LEVER: Record<ModuleType, string> = {
  breaker: "bg-foreground/80",
  rcd: "bg-primary",
  main: "bg-destructive",
  other: "bg-muted-foreground/40",
}

function highlightSets(panel: PanelIndex, selectedKey?: string | null) {
  const key = selectedKey?.toUpperCase()
  const selected = panel.modules.find((m) => m.key === key)
  const related = new Set<string>()
  if (selected?.upstream) related.add(selected.upstream.key)
  for (const m of selected?.protects ?? []) related.add(m.key)
  return { selected: selected?.key, related }
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const keys = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End",
  ]
  if (!keys.includes(event.key)) return
  const current = (event.target as HTMLElement).closest<HTMLElement>(
    "[data-module]"
  )
  if (!current) return
  const all = [
    ...event.currentTarget.querySelectorAll<HTMLElement>("[data-module]"),
  ]
  const i = all.indexOf(current)
  const row = Number(current.dataset.row)
  const slot = Number(current.dataset.col)
  let next: HTMLElement | undefined
  if (event.key === "ArrowLeft") next = all[i - 1]
  if (event.key === "ArrowRight") next = all[i + 1]
  if (event.key === "Home") next = all[0]
  if (event.key === "End") next = all.at(-1)
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    const rows = [...new Set(all.map((el) => Number(el.dataset.row)))]
    const target = rows[rows.indexOf(row) + (event.key === "ArrowUp" ? -1 : 1)]
    if (target !== undefined) {
      const inRow = all.filter((el) => Number(el.dataset.row) === target)
      next =
        [...inRow].reverse().find((el) => Number(el.dataset.col) <= slot) ??
        inRow[0]
    }
  }
  if (!next) return
  event.preventDefault()
  next.focus()
  next.scrollIntoView({ block: "nearest", inline: "nearest" })
}

export function PanelView({
  panel,
  selectedKey,
  mini = false,
  className,
}: {
  panel: PanelIndex
  selectedKey?: string | null
  mini?: boolean
  className?: string
}) {
  const { selected, related } = highlightSets(panel, selectedKey)
  const hasSelection = Boolean(selected)

  return (
    <div
      aria-hidden={mini || undefined}
      className={cn(
        "rounded-3xl bg-muted p-3",
        mini && "pointer-events-none p-2",
        className
      )}
    >
      <div
        className="flex flex-col gap-3"
        onKeyDown={mini ? undefined : moveFocus}
      >
        {panel.rows.map(({ row, modules }) => (
          <div key={row} className="flex flex-col gap-1">
            {!mini && (
              <span className="px-1 text-xs text-muted-foreground">
                Row {row}
              </span>
            )}
            <div
              className="relative grid gap-0.5 sm:gap-1"
              style={{
                gridTemplateColumns: `repeat(${panel.cols}, minmax(0, 1fr))`,
              }}
            >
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
                    hasSelection &&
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
  const className = cn(
    "relative flex flex-col items-center rounded-xl border bg-card text-card-foreground outline-none",
    mini ? "h-12 gap-1 pt-1.5" : "h-24 gap-2 pt-2 pb-1.5 sm:px-1 lg:h-32",
    "data-[selected]:z-10 data-[selected]:border-primary data-[selected]:ring-3 data-[selected]:ring-primary/40",
    "data-[related]:border-dashed data-[related]:border-primary",
    "data-[dimmed]:*:opacity-40"
  )
  const content = (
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
  const style = { gridColumn: `span ${m.units}` }
  const state = {
    "data-selected": selected ? "" : undefined,
    "data-related": related ? "" : undefined,
    "data-dimmed": dimmed ? "" : undefined,
  }

  if (mini) {
    return (
      <div className={className} style={style} {...state}>
        {content}
      </div>
    )
  }

  return (
    <ItemLink
      itemKey={m.key}
      aria-label={`${m.code}${m.label ? `, ${m.label}` : ""}`}
      aria-current={selected ? "true" : undefined}
      data-module=""
      data-row={m.row}
      data-col={m.slot}
      className={cn(
        className,
        "transition-transform hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97]"
      )}
      style={style}
      {...state}
    >
      {content}
    </ItemLink>
  )
}
