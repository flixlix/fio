import type { layoutPanel } from "@workspace/core"
import { cssVars } from "@workspace/ui/lib/css-vars"

export type RowLayout = ReturnType<typeof layoutPanel>[number]

export function FreeSpace({ free }: { free: number }) {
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
