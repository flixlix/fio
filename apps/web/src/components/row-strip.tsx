import { slotsUsed } from "@workspace/core"
import type { PanelIndex } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { Fragment, useLayoutEffect, useMemo, useRef } from "react"

import { ItemLink } from "@/components/item-link"

const SLOT = "1.5rem"
const CODE = "relative text-xs font-semibold tabular-nums"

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
  interactive = false,
}: {
  panel: PanelIndex
  row: number
  activeKey: string
  interactive?: boolean
}) {
  const list = useRef<HTMLUListElement>(null)
  const switches = useMemo(
    () => panel.rows.find((r) => r.row === row)?.switches ?? [],
    [panel, row]
  )
  const used = slotsUsed(switches)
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
    <ul
      ref={list}
      aria-label={`Row ${row}`}
      className="relative grid [scrollbar-width:none] overflow-x-auto overscroll-x-contain rounded-2xl border bg-card"
      style={style}
    >
      {switches.map((m, i) => (
        <Fragment key={m.id}>
          <Gap slots={m.gap ?? 0} />
          <StripCell
            itemKey={m.key}
            code={m.code}
            slots={m.slots}
            active={m.key === activeKey}
            first={i === 0 && (m.gap ?? 0) === 0}
            last={i === switches.length - 1 && used >= panel.cols}
            interactive={interactive}
          />
        </Fragment>
      ))}
    </ul>
  )
}

function Gap({ slots }: { slots: number }) {
  const style = useMemo(() => ({ gridColumn: `span ${slots}` }), [slots])
  if (slots <= 0) return null
  return <li aria-hidden className="border-r bg-muted/40" style={style} />
}

function StripCell({
  itemKey,
  code,
  slots,
  active,
  first,
  last,
  interactive,
}: {
  itemKey: string
  code: string
  slots: number
  active: boolean
  first: boolean
  last: boolean
  interactive: boolean
}) {
  const style = useMemo(() => ({ gridColumn: `span ${slots}` }), [slots])
  return (
    <li
      data-key={itemKey}
      style={style}
      className={cn(
        "relative flex h-14 border-r text-foreground/70 last:border-r-0",
        active && "z-10 text-primary"
      )}
    >
      {active && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 animate-in rounded-lg ring-2 ring-primary duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] animation-delay-150 fill-mode-both zoom-in-95 fade-in ring-inset",
            first && "rounded-l-2xl",
            last && "rounded-r-2xl"
          )}
        />
      )}
      {interactive ? (
        <ItemLink
          itemKey={itemKey}
          aria-current={active}
          className="flex flex-1 items-center justify-center outline-none hover:bg-muted focus-visible:bg-muted"
        >
          <span className={CODE}>{code}</span>
        </ItemLink>
      ) : (
        <span className="flex flex-1 items-center justify-center">
          <span className={CODE}>{code}</span>
        </span>
      )}
    </li>
  )
}
