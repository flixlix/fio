import * as React from "react"
import { layoutPanel } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { cssVars } from "@workspace/ui/lib/css-vars"
import { hasContent } from "@workspace/ui/lib/nodes"
import { cn } from "@workspace/ui/lib/utils"

import { TileText } from "@/components/tile-text"
import { FADED_TILE, RELATED_TILE } from "@/lib/feed-tile"
import { typeName } from "@/lib/switch-names"
import type { TileWords } from "@/lib/switch-names"
import { Gap, RestOfRow, RowRange } from "./panel-row-extras"
import type { RenderFree, RowLayout } from "./panel-row-extras"

type TileKeyDown = (
  event: React.KeyboardEvent<HTMLButtonElement>,
  sw: Switch
) => void

export type PanelBoardProps = {
  panel: Panel
  selectedId?: string | null
  onActivate: (sw: Switch) => void
  onTileKeyDown?: TileKeyDown
  wordsOf?: (sw: Switch) => TileWords
  renderTileBadge?: (sw: Switch) => React.ReactNode
  faded?: (sw: Switch) => boolean
  related?: (sw: Switch) => boolean
  renderFree?: RenderFree
  rowClassName?: (row: number) => string
  tileTransitions?: boolean
  quietCodes?: boolean
  dense?: boolean
  dropId?: string | null
  ariaLabel?: string
}

const emptyStyle: React.CSSProperties = {}

function BoardRow({ row, props }: { row: RowLayout; props: PanelBoardProps }) {
  const { panel, selectedId, faded, related, renderTileBadge } = props
  const wordsOf =
    props.wordsOf ?? ((sw: Switch) => ({ where: "", what: sw.label }))
  const free = panel.slotsPerRow - row.usedSlots
  return (
    <div
      data-panel-row={row.row}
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
          className={cn(
            "grid min-h-14 min-w-0 flex-1 grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-1.5 sm:min-h-24",
            props.dense === true && "min-h-20 sm:min-h-31 lg:gap-1"
          )}
          style={cssVars({ "--cols": panel.slotsPerRow })}
          aria-label={`Row ${row.row}`}
        >
          {row.switches.map(({ sw }) => (
            <React.Fragment key={sw.id}>
              <Gap slots={sw.gap ?? 0} />
              <li
                className="col-span-(--u) flex"
                style={cssVars({
                  "--u": Math.min(sw.slots, panel.slotsPerRow),
                })}
              >
                <SwitchTile
                  sw={sw}
                  words={wordsOf(sw)}
                  selected={sw.id === selectedId}
                  drop={sw.id === props.dropId}
                  transition={props.tileTransitions ?? false}
                  quiet={props.quietCodes ?? false}
                  dense={props.dense ?? false}
                  faded={faded?.(sw) ?? false}
                  related={related?.(sw) ?? false}
                  badge={renderTileBadge?.(sw)}
                  onActivate={props.onActivate}
                  onKeyDown={props.onTileKeyDown}
                />
              </li>
            </React.Fragment>
          ))}
          <RestOfRow row={row} free={free} renderFree={props.renderFree} />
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
        className={cn(
          "flex min-w-[calc(var(--cols)*4.25rem)] flex-col gap-3 rounded-2xl border bg-muted/40 p-3",
          props.dense === true &&
            "lg:min-w-[calc(var(--cols)*3.75rem)] xl:min-w-[calc(var(--cols)*3.25rem)]"
        )}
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
  words,
  selected,
  drop,
  faded,
  related,
  badge,
  transition,
  quiet,
  dense,
  onActivate,
  onKeyDown,
}: {
  sw: Switch
  words: TileWords
  selected: boolean
  drop: boolean
  faded: boolean
  related: boolean
  badge: React.ReactNode
  transition: boolean
  quiet: boolean
  dense: boolean
  onActivate: (m: Switch) => void
  onKeyDown: TileKeyDown | undefined
}) {
  const name = [sw.code, typeName(sw), sw.rating, words.where, words.what]
    .filter((part) => part !== "")
    .join(", ")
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
      data-faded={faded ? true : null}
      data-drop={drop ? true : null}
      style={style}
      aria-pressed={selected}
      aria-label={name}
      onClick={() => {
        onActivate(sw)
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e, sw)
      }}
      className={cn(
        "group flex w-full min-w-0 flex-col items-start gap-1 overflow-hidden rounded-lg border bg-card px-2 py-2.5 text-left text-card-foreground transition-[background-color,border-color,box-shadow,color,transform] duration-150 ease-out outline-none select-none hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] motion-reduce:transition-none",
        RELATED_TILE,
        FADED_TILE,
        "data-selected:border-primary data-selected:bg-card data-selected:shadow-[inset_0_0_0_1px_var(--color-primary)] data-selected:hover:bg-card",
        "data-drop:border-primary data-drop:bg-primary/20",
        dense && "lg:px-1 lg:tracking-tighter"
      )}
    >
      <span
        className={cn(
          "max-w-full truncate text-sm font-semibold tracking-tight tabular-nums group-data-faded:font-normal",
          quiet &&
            "opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 group-data-selected:text-primary group-data-selected:opacity-100 motion-reduce:transition-none"
        )}
      >
        {sw.code}
      </span>
      <span className="hidden max-w-full text-[11px] leading-snug break-words hyphens-auto text-muted-foreground group-hover:text-foreground group-data-related:text-foreground sm:line-clamp-5 sm:in-data-related:line-clamp-3">
        <TileText words={words} />
      </span>
      {hasContent(badge) && <span className="mt-auto flex">{badge}</span>}
    </button>
  )
}
