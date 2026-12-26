import type { layoutPanel } from "@workspace/core"
import type { ReactNode } from "react"
import { cssVars } from "@workspace/ui/lib/css-vars"

export type RenderFree = (row: number, free: number) => ReactNode
export type RowLayout = ReturnType<typeof layoutPanel>[number]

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

export function Gap({ slots }: { slots: number }) {
  if (slots <= 0) return null
  return (
    <li
      aria-hidden
      className="col-span-(--gap) flex items-center justify-center text-xs text-muted-foreground"
      style={cssVars({ "--gap": slots })}
    >
      {slots} free
    </li>
  )
}

export function RowRange({ row }: { row: RowLayout }) {
  const first = row.switches.at(0)?.sw.code
  const last = row.switches.at(-1)?.sw.code
  return (
    <span
      aria-hidden
      className="flex w-14 shrink-0 items-center justify-end text-xs text-muted-foreground tabular-nums"
    >
      {first === last ? first : `${first}–${last}`}
    </span>
  )
}

export function RestOfRow({
  row,
  free,
  renderFree,
}: {
  row: RowLayout
  free: number
  renderFree: RenderFree | undefined
}) {
  if (free > 0 && renderFree) {
    return (
      <li
        className="col-span-(--free) col-end-[-1] flex"
        style={cssVars({ "--free": free })}
      >
        {renderFree(row.row, free)}
      </li>
    )
  }
  if (row.switches.length > 0) return <FreeSpace free={free} />
  return (
    <li className="col-span-full flex items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
      Empty row
    </li>
  )
}
