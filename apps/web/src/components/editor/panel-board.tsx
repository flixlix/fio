import * as React from "react"
import { layoutPanel } from "@workspace/core"
import type { Module, Panel } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { hasContent } from "@workspace/ui/lib/nodes"
import { cssVars } from "@workspace/ui/lib/css-vars"
import { cn } from "@workspace/ui/lib/utils"

const typeLabels: Record<Module["type"], string> = {
  breaker: "breaker",
  rcd: "RCD",
  main: "main switch",
  other: "other",
}

function tileLabel(module: Module) {
  const extras = [module.rating, module.label].filter((part) => part !== "")
  return [module.code, typeLabels[module.type], ...extras].join(", ")
}

const leverTone: Record<Module["type"], string> = {
  breaker: "bg-foreground/80",
  rcd: "bg-primary",
  main: "bg-destructive",
  other: "bg-muted-foreground/60",
}

export type PanelBoardProps = {
  panel: Panel
  selectedId?: string | null
  onActivate: (module: Module) => void
  onTileKeyDown?: (
    event: React.KeyboardEvent<HTMLButtonElement>,
    module: Module
  ) => void
  renderTileBadge?: (module: Module) => React.ReactNode
  dimmed?: (module: Module) => boolean
  renderRowFooter?: (row: number) => React.ReactNode
  renderRowAction?: (row: number) => React.ReactNode
  ariaLabel?: string
}

export function PanelBoard({
  panel,
  selectedId,
  onActivate,
  onTileKeyDown,
  renderTileBadge,
  dimmed,
  renderRowFooter,
  renderRowAction,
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
            <span className="ms-auto">{renderRowAction?.(row.row)}</span>
          </div>
          <div className="relative">
            <div
              aria-hidden
              className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-foreground/10"
            />
            <ul
              className="relative grid min-h-20 grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-1 sm:min-h-28"
              style={cssVars({ "--cols": panel.unitsPerRow })}
              aria-label={`Row ${row.row}`}
            >
              {row.modules.map(({ module }) => (
                <li
                  key={module.id}
                  className="col-span-(--u) flex"
                  style={cssVars({
                    "--u": Math.min(module.units, panel.unitsPerRow),
                  })}
                >
                  <ModuleTile
                    module={module}
                    selected={module.id === selectedId}
                    dimmed={dimmed?.(module) ?? false}
                    badge={renderTileBadge?.(module)}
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
          {renderRowFooter?.(row.row)}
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
  badge: React.ReactNode
  onActivate: (m: Module) => void
  onKeyDown:
    | ((e: React.KeyboardEvent<HTMLButtonElement>, m: Module) => void)
    | undefined
}) {
  return (
    <button
      type="button"
      data-module-id={module.id}
      data-selected={selected ? true : null}
      aria-pressed={selected}
      aria-label={tileLabel(module)}
      onClick={() => {
        onActivate(module)
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e, module)
      }}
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
      {hasContent(badge) && (
        <span className="mt-auto flex max-w-full justify-center">{badge}</span>
      )}
    </button>
  )
}
