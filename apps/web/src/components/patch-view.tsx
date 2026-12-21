import { portKey } from "@workspace/core"
import type { CabinetIndex, PortView } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"

import { ItemLink } from "@/components/item-link"

const TILE = cn(
  "relative flex h-full items-center justify-center text-muted-foreground tabular-nums outline-none",
  "data-[used=true]:font-semibold data-[used=true]:text-foreground",
  "data-[selected=true]:font-semibold data-[selected=true]:text-primary",
  "data-[selected=true]:after:absolute data-[selected=true]:after:inset-0.5 data-[selected=true]:after:rounded-lg data-[selected=true]:after:ring-2 data-[selected=true]:after:ring-primary data-[selected=true]:after:ring-inset"
)

function portName(port: PortView | null, n: number) {
  if (!port) return `Port ${n}, spare`
  const where = [port.room, port.jack].filter((p) => p !== "").join(" ")
  return where === "" ? `Port ${n}` : `Port ${n}, ${where}`
}

function PortCell({
  n,
  cabinet,
  selected,
  mini,
}: {
  n: number
  cabinet: CabinetIndex
  selected: string
  mini: boolean
}) {
  const key = portKey(n, cabinet.ordinal)
  const port = cabinet.portByN.get(n) ?? null
  const isSelected = selected === key
  const dataState = { "data-selected": isSelected, "data-used": port !== null }
  if (mini) {
    return (
      <span className={cn(TILE, "text-xs")} {...dataState}>
        P{n}
      </span>
    )
  }
  return (
    <ItemLink
      itemKey={key}
      aria-label={portName(port, n)}
      aria-current={isSelected}
      className={cn(
        TILE,
        "text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
      )}
      {...dataState}
    >
      P{n}
    </ItemLink>
  )
}

export function PatchView({
  cabinet,
  selectedKey = "",
  mini = false,
  className = "",
}: {
  cabinet: CabinetIndex
  selectedKey?: string
  mini?: boolean
  className?: string
}) {
  const numbers = Array.from({ length: cabinet.portCount }, (_, i) => i + 1)
  const selected = selectedKey.toUpperCase()
  return (
    <div
      aria-hidden={mini}
      className={cn(
        "overflow-hidden rounded-2xl border bg-card",
        mini && "pointer-events-none",
        className
      )}
    >
      <ol
        className={cn(
          "-mr-px -mb-px grid grid-cols-8",
          !mini && "sm:grid-cols-12"
        )}
      >
        {numbers.map((n) => (
          <li
            key={n}
            className={cn("border-r border-b", mini ? "h-10" : "h-12")}
          >
            <PortCell n={n} cabinet={cabinet} selected={selected} mini={mini} />
          </li>
        ))}
      </ol>
    </div>
  )
}
