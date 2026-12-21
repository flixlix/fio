import type { PanelIndex } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { useLayoutEffect, useMemo, useRef } from "react"

const SLOT = "1.5rem"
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
  const switches = useMemo(
    () => panel.rows.find((r) => r.row === row)?.switches ?? [],
    [panel, row]
  )
  const style = useMemo(
    () => ({
      gridTemplateColumns: `repeat(${panel.cols}, minmax(${SLOT}, 1fr))`,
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
        className="relative grid [scrollbar-width:none] overflow-x-auto overscroll-x-contain rounded-2xl border bg-card shadow-xs"
        style={style}
      >
        {switches.map((m) => (
          <StripCell
            key={m.id}
            itemKey={m.key}
            code={m.code}
            slots={m.slots}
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
  slots,
  active,
}: {
  itemKey: string
  code: string
  slots: number
  active: boolean
}) {
  const style = useMemo(() => ({ gridColumn: `span ${slots}` }), [slots])
  return (
    <li
      data-key={itemKey}
      aria-current={active}
      style={style}
      className={cn(
        "relative flex h-14 items-center justify-center border-r text-foreground/70 last:border-r-0",
        active && "z-10 font-semibold text-foreground"
      )}
    >
      {active && (
        <span
          aria-hidden
          className="absolute inset-0 animate-in rounded-lg ring-2 ring-primary duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] animation-delay-150 fill-mode-both zoom-in-95 fade-in ring-inset"
        />
      )}
      <span className="relative text-xs font-semibold tabular-nums">
        {code}
      </span>
    </li>
  )
}
