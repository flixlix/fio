import type { ModuleType, PanelIndex } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { useLayoutEffect, useMemo, useRef } from "react"

const LEVER: Record<ModuleType, string> = {
  breaker: "bg-foreground/70",
  rcd: "bg-foreground/70",
  main: "bg-destructive",
  other: "bg-muted-foreground/40",
}

const UNIT = "1.5rem"
const SCROLLS_AFTER = 12

function centerActive(list: HTMLElement | null, key: string) {
  const active = list?.querySelector<HTMLElement>(`[data-key="${key}"]`)
  if (!list || !active) return
  const left = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2
  list.scrollLeft = Math.max(0, left)
}

export function RowStrip({
  panel,
  row,
  activeKey,
}: {
  panel: PanelIndex
  row: number
  activeKey: string
}) {
  const list = useRef<HTMLUListElement>(null)
  const modules = useMemo(
    () => panel.rows.find((r) => r.row === row)?.modules ?? [],
    [panel, row]
  )
  const style = useMemo(
    () => ({
      gridTemplateColumns: `repeat(${panel.cols}, minmax(${UNIT}, 1fr))`,
    }),
    [panel.cols]
  )
  useLayoutEffect(() => {
    centerActive(list.current, activeKey)
  }, [activeKey])

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">
          Row {row} of {panel.panel.rowCount}
        </span>
        {panel.cols > SCROLLS_AFTER && <span>Swipe to see the rest</span>}
      </figcaption>
      <ul
        ref={list}
        className="relative grid [scrollbar-width:none] gap-0.5 overflow-x-auto overscroll-x-contain rounded-2xl bg-muted p-2"
        style={style}
      >
        {modules.map((m) => (
          <StripCell
            key={m.id}
            itemKey={m.key}
            code={m.code}
            type={m.type}
            units={m.units}
            active={m.key === activeKey}
          />
        ))}
      </ul>
    </figure>
  )
}

function StripCell({
  itemKey,
  code,
  type,
  units,
  active,
}: {
  itemKey: string
  code: string
  type: ModuleType
  units: number
  active: boolean
}) {
  const style = useMemo(() => ({ gridColumn: `span ${units}` }), [units])
  return (
    <li
      data-key={itemKey}
      aria-current={active}
      style={style}
      className={cn(
        "flex h-16 flex-col items-center gap-1.5 rounded-lg border bg-card pt-2 text-muted-foreground",
        active &&
          "z-10 border-primary bg-primary/10 text-foreground ring-3 ring-primary/40"
      )}
    >
      <span className="text-[11px] font-semibold tabular-nums">{code}</span>
      <span
        className={cn(
          "h-5 w-2.5 rounded-sm",
          active ? "bg-primary" : LEVER[type]
        )}
      />
    </li>
  )
}
