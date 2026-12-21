import * as React from "react"
import { layoutPanel } from "@workspace/core"
import type { Module, Panel } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { cssVars } from "@workspace/ui/lib/css-vars"
import { hasContent } from "@workspace/ui/lib/nodes"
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

type TileKeyDown = (
  event: React.KeyboardEvent<HTMLButtonElement>,
  module: Module
) => void

export type PanelBoardProps = {
  panel: Panel
  selectedId?: string | null
  onActivate: (module: Module) => void
  onTileKeyDown?: TileKeyDown
  renderTileBadge?: (module: Module) => React.ReactNode
  dimmed?: (module: Module) => boolean
  related?: (module: Module) => boolean
  renderRowFooter?: (row: number) => React.ReactNode
  ariaLabel?: string
}

type RowLayout = ReturnType<typeof layoutPanel>[number]

function FreeSpace({ free }: { free: number }) {
  if (free <= 0) return null
  return (
    <li
      aria-hidden
      className="col-span-(--free) col-end-[-1] flex items-center justify-center text-xs text-muted-foreground"
      style={cssVars({ "--free": free })}
    >
      {free} free
    </li>
  )
}

function BoardRow({ row, props }: { row: RowLayout; props: PanelBoardProps }) {
  const { panel, selectedId, dimmed, related, renderTileBadge } = props
  const free = panel.unitsPerRow - row.usedUnits
  return (
    <div data-panel-row className="flex flex-col gap-2">
      <div className="flex items-stretch gap-2">
        <span
          aria-hidden
          className="flex w-4 shrink-0 items-center justify-center text-xs text-muted-foreground tabular-nums"
        >
          {row.row}
        </span>
        <ul
          className="grid min-h-14 min-w-0 flex-1 grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-1.5 sm:min-h-24"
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
                related={related?.(module) ?? false}
                badge={renderTileBadge?.(module)}
                onActivate={props.onActivate}
                onKeyDown={props.onTileKeyDown}
              />
            </li>
          ))}
          {row.modules.length === 0 ? (
            <li className="col-span-full flex items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
              Empty row
            </li>
          ) : (
            <FreeSpace free={free} />
          )}
        </ul>
      </div>
      {row.overflow && (
        <Badge variant="destructive" className="ms-6">
          Row {row.row} is too wide
        </Badge>
      )}
      {hasContent(props.renderRowFooter?.(row.row)) && (
        <div className="ps-6">{props.renderRowFooter?.(row.row)}</div>
      )}
    </div>
  )
}

export function PanelBoard(props: PanelBoardProps) {
  const { panel, ariaLabel } = props
  const rows = layoutPanel(panel)
  return (
    <div className="[scrollbar-width:none] overflow-x-auto overscroll-x-contain">
      <div
        data-panel-board
        aria-label={ariaLabel ?? panel.name}
        className="flex min-w-[calc(var(--cols)*4.25rem)] flex-col gap-3 rounded-2xl border bg-muted/40 p-3"
        style={cssVars({ "--cols": panel.unitsPerRow })}
      >
        {rows.map((row) => (
          <BoardRow key={row.row} row={row} props={props} />
        ))}
      </div>
    </div>
  )
}

function ModuleTile({
  module,
  selected,
  dimmed,
  related,
  badge,
  onActivate,
  onKeyDown,
}: {
  module: Module
  selected: boolean
  dimmed: boolean
  related: boolean
  badge: React.ReactNode
  onActivate: (m: Module) => void
  onKeyDown: TileKeyDown | undefined
}) {
  return (
    <button
      type="button"
      data-module-id={module.id}
      data-selected={selected ? true : null}
      data-related={related ? true : null}
      aria-pressed={selected}
      aria-label={tileLabel(module)}
      onClick={() => {
        onActivate(module)
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e, module)
      }}
      className={cn(
        "flex w-full min-w-0 flex-col items-start gap-1 overflow-hidden rounded-lg border bg-card px-2 py-2.5 text-left text-card-foreground transition-[background-color,border-color,transform] duration-150 ease-out outline-none select-none hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] motion-reduce:transition-none",
        "data-related:bg-muted data-selected:border-primary data-selected:bg-card data-selected:shadow-[inset_0_0_0_1px_var(--color-primary)]",
        dimmed && "text-muted-foreground"
      )}
    >
      <span className="max-w-full truncate text-sm font-semibold tracking-tight tabular-nums">
        {module.code}
      </span>
      <span className="line-clamp-3 hidden text-[11px] leading-snug hyphens-auto text-muted-foreground sm:block">
        {module.label}
      </span>
      {hasContent(badge) && <span className="mt-auto flex">{badge}</span>}
    </button>
  )
}
