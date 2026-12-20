import * as React from "react"
import { layoutPanel, type Module, type Panel } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"

export const rcdTones = [
  "bg-primary text-primary-foreground",
  "bg-foreground text-background",
  "bg-chart-1 text-foreground",
  "bg-destructive text-primary-foreground",
  "bg-muted-foreground text-background",
] as const

export function rcdToneMap(panel: Panel) {
  const map = new Map<string, string>()
  panel.modules
    .filter((m) => m.type === "rcd")
    .forEach((m, i) => map.set(m.id, rcdTones[i % rcdTones.length]!))
  return map
}

const leverTone: Record<Module["type"], string> = {
  breaker: "bg-foreground/80",
  rcd: "bg-primary",
  main: "bg-destructive",
  other: "bg-muted-foreground/60",
}

export interface PanelBoardProps {
  panel: Panel
  selectedId?: string | null
  onActivate: (module: Module) => void
  onTileKeyDown?: (
    event: React.KeyboardEvent<HTMLButtonElement>,
    module: Module
  ) => void
  tileBadge?: (module: Module) => React.ReactNode
  dimmed?: (module: Module) => boolean
  rowFooter?: (row: number) => React.ReactNode
  rowAction?: (row: number) => React.ReactNode
  ariaLabel?: string
}

export function focusModuleTile(id: string) {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-module-id="${id}"]`)?.focus()
  })
}

export function moveTileFocus(from: HTMLElement, delta: number) {
  const board = from.closest("[data-panel-board]")
  if (!board) return
  const tiles = [...board.querySelectorAll<HTMLElement>("[data-module-id]")]
  const i = tiles.indexOf(from)
  tiles[Math.max(0, Math.min(tiles.length - 1, i + delta))]?.focus()
}

export function moveTileFocusRow(from: HTMLElement, delta: number) {
  const board = from.closest("[data-panel-board]")
  const row = from.closest<HTMLElement>("[data-panel-row]")
  if (!board || !row) return
  const rows = [...board.querySelectorAll<HTMLElement>("[data-panel-row]")]
  for (
    let i = rows.indexOf(row) + delta;
    i >= 0 && i < rows.length;
    i += delta
  ) {
    const tiles = [
      ...rows[i]!.querySelectorAll<HTMLElement>("[data-module-id]"),
    ]
    const index = [...row.querySelectorAll("[data-module-id]")].indexOf(from)
    const target = tiles[Math.min(index, tiles.length - 1)]
    if (target) {
      target.focus()
      return
    }
  }
}

export function PanelBoard({
  panel,
  selectedId,
  onActivate,
  onTileKeyDown,
  tileBadge,
  dimmed,
  rowFooter,
  rowAction,
  ariaLabel,
}: PanelBoardProps) {
  const rows = layoutPanel(panel)
  return (
    <div
      data-panel-board
      aria-label={ariaLabel ?? panel.name}
      className="flex flex-col gap-3 rounded-3xl bg-muted p-3 sm:p-4"
    >
      {rows.map((row) => (
        <div key={row.row} data-panel-row className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Row {row.row}</span>
            <span className="tabular-nums">
              {row.usedUnits}/{panel.unitsPerRow} units
            </span>
            {row.overflow && <Badge variant="destructive">Too wide</Badge>}
            <span className="ms-auto">{rowAction?.(row.row)}</span>
          </div>
          <div className="relative">
            <div
              aria-hidden
              className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-foreground/10"
            />
            <ul
              className="relative grid min-h-20 grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-1 sm:min-h-28"
              style={{ "--cols": panel.unitsPerRow } as React.CSSProperties}
              aria-label={`Row ${row.row}`}
            >
              {row.modules.map(({ module }) => (
                <li
                  key={module.id}
                  className="col-span-(--u) flex"
                  style={
                    {
                      "--u": Math.min(module.units, panel.unitsPerRow),
                    } as React.CSSProperties
                  }
                >
                  <ModuleTile
                    module={module}
                    selected={module.id === selectedId}
                    dimmed={dimmed?.(module) ?? false}
                    badge={tileBadge?.(module)}
                    onActivate={onActivate}
                    onKeyDown={onTileKeyDown}
                  />
                </li>
              ))}
              {row.modules.length === 0 && (
                <li className="col-span-full flex min-h-20 items-center justify-center rounded-xl border border-dashed border-foreground/15 text-xs text-muted-foreground sm:min-h-28">
                  Empty row
                </li>
              )}
            </ul>
          </div>
          {rowFooter?.(row.row)}
        </div>
      ))}
    </div>
  )
}

function ModuleTile({
  module,
  selected,
  dimmed,
  badge,
  onActivate,
  onKeyDown,
}: {
  module: Module
  selected: boolean
  dimmed: boolean
  badge?: React.ReactNode
  onActivate: (m: Module) => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLButtonElement>, m: Module) => void
}) {
  const typeLabel =
    module.type === "rcd"
      ? "RCD"
      : module.type === "main"
        ? "main switch"
        : module.type
  return (
    <button
      type="button"
      data-module-id={module.id}
      data-selected={selected || undefined}
      aria-pressed={selected}
      aria-label={`${module.code}, ${typeLabel}${module.rating ? `, ${module.rating}` : ""}${module.label ? `, ${module.label}` : ""}`}
      onClick={() => onActivate(module)}
      onKeyDown={(e) => onKeyDown?.(e, module)}
      className={cn(
        "group/tile relative flex h-20 w-full flex-col items-center gap-1 overflow-hidden rounded-lg border border-foreground/10 bg-background px-0 pt-1.5 pb-1 text-center shadow-xs transition-[box-shadow,opacity,transform] outline-none select-none hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/40 active:scale-[0.97] sm:h-28 data-selected:border-primary data-selected:ring-2 data-selected:ring-primary",
        dimmed && "opacity-45"
      )}
    >
      <span className="max-w-full truncate text-[11px] font-semibold tracking-tight tabular-nums sm:text-xs">
        {module.code}
      </span>
      <span
        aria-hidden
        className={cn(
          "h-5 w-2 shrink-0 rounded-sm sm:h-6 sm:w-2.5",
          leverTone[module.type]
        )}
      />
      <span className="hidden px-0.5 text-[10px] leading-tight text-muted-foreground sm:line-clamp-3">
        {module.label}
      </span>
      {badge && (
        <span className="mt-auto flex max-w-full justify-center">{badge}</span>
      )}
    </button>
  )
}
