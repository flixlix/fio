import * as React from "react"
import { layoutPanel } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { cssVars } from "@workspace/ui/lib/css-vars"
import { hasContent } from "@workspace/ui/lib/nodes"
import { cn } from "@workspace/ui/lib/utils"

import { FreeSpace, RowRange } from "./panel-row-extras"
import type { RowLayout } from "./panel-row-extras"

const typeLabels: Record<Switch["type"], string> = {
  breaker: "breaker",
  rcd: "RCD",
  main: "main switch",
  other: "other",
}

function tileLabel(sw: Switch) {
  const extras = [sw.rating, sw.label].filter((part) => part !== "")
  return [sw.code, typeLabels[sw.type], ...extras].join(", ")
}

type TileKeyDown = (
  event: React.KeyboardEvent<HTMLButtonElement>,
  sw: Switch
) => void

export type PanelBoardProps = {
  panel: Panel
  selectedId?: string | null
  onActivate: (sw: Switch) => void
  onTileKeyDown?: TileKeyDown
  renderTileBadge?: (sw: Switch) => React.ReactNode
  dimmed?: (sw: Switch) => boolean
  related?: (sw: Switch) => boolean
  renderRowFooter?: (row: number) => React.ReactNode
  rowClassName?: (row: number) => string
  tileTransitions?: boolean
  quietCodes?: boolean
  ariaLabel?: string
}

const emptyStyle: React.CSSProperties = {}

function BoardRow({ row, props }: { row: RowLayout; props: PanelBoardProps }) {
  const { panel, selectedId, dimmed, related, renderTileBadge } = props
  const free = panel.slotsPerRow - row.usedSlots
  return (
    <div
      data-panel-row
      className={cn("flex flex-col gap-2", props.rowClassName?.(row.row))}
    >
      <div className="flex items-stretch gap-2">
        <span
          aria-hidden
          className="flex w-4 shrink-0 items-center justify-center text-xs text-muted-foreground tabular-nums"
        >
          {row.row}
        </span>
        <ul
          className="grid min-h-14 min-w-0 flex-1 grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-1.5 sm:min-h-24"
          style={cssVars({ "--cols": panel.slotsPerRow })}
          aria-label={`Row ${row.row}`}
        >
          {row.switches.map(({ sw }) => (
            <li
              key={sw.id}
              className="col-span-(--u) flex"
              style={cssVars({
                "--u": Math.min(sw.slots, panel.slotsPerRow),
              })}
            >
              <SwitchTile
                sw={sw}
                selected={sw.id === selectedId}
                transition={props.tileTransitions ?? false}
                quiet={props.quietCodes ?? false}
                dimmed={dimmed?.(sw) ?? false}
                related={related?.(sw) ?? false}
                badge={renderTileBadge?.(sw)}
                onActivate={props.onActivate}
                onKeyDown={props.onTileKeyDown}
              />
            </li>
          ))}
          {row.switches.length === 0 ? (
            <li className="col-span-full flex items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
              Empty row
            </li>
          ) : (
            <FreeSpace free={free} />
          )}
        </ul>
        {props.quietCodes === true && row.switches.length > 0 && (
          <RowRange row={row} />
        )}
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
        style={cssVars({ "--cols": panel.slotsPerRow })}
      >
        {rows.map((row) => (
          <BoardRow key={row.row} row={row} props={props} />
        ))}
      </div>
    </div>
  )
}

function SwitchTile({
  sw,
  selected,
  dimmed,
  related,
  badge,
  transition,
  quiet,
  onActivate,
  onKeyDown,
}: {
  sw: Switch
  selected: boolean
  dimmed: boolean
  related: boolean
  badge: React.ReactNode
  transition: boolean
  quiet: boolean
  onActivate: (m: Switch) => void
  onKeyDown: TileKeyDown | undefined
}) {
  const style = React.useMemo(
    () => (transition ? { viewTransitionName: `tile-${sw.id}` } : emptyStyle),
    [transition, sw.id]
  )
  return (
    <button
      type="button"
      data-switch-id={sw.id}
      data-selected={selected ? true : null}
      data-related={related ? true : null}
      style={style}
      aria-pressed={selected}
      aria-label={tileLabel(sw)}
      onClick={() => {
        onActivate(sw)
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e, sw)
      }}
      className={cn(
        "group flex w-full min-w-0 flex-col items-start gap-1 overflow-hidden rounded-lg border bg-card px-2 py-2.5 text-left text-card-foreground transition-[background-color,border-color,transform] duration-150 ease-out outline-none select-none hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] motion-reduce:transition-none",
        "data-related:bg-muted data-selected:border-primary data-selected:bg-card data-selected:shadow-[inset_0_0_0_1px_var(--color-primary)]",
        dimmed && "text-muted-foreground"
      )}
    >
      <span
        className={cn(
          "max-w-full truncate text-sm font-semibold tracking-tight tabular-nums",
          quiet &&
            "opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 group-data-selected:text-primary group-data-selected:opacity-100 motion-reduce:transition-none"
        )}
      >
        {sw.code}
      </span>
      <span className="line-clamp-3 hidden text-[11px] leading-snug hyphens-auto text-muted-foreground sm:block">
        {sw.label}
      </span>
      {hasContent(badge) && <span className="mt-auto flex">{badge}</span>}
    </button>
  )
}
