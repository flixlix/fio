import { RiFlashlightFill } from "@remixicon/react"
import { cn } from "@workspace/ui/lib/utils"

import { ItemLink } from "@/components/item-link"
import { portKey } from "@workspace/core"
import type { CabinetIndex, PortView } from "@workspace/core"

const PORT = cn(
  "flex aspect-[3/4] flex-col items-center justify-between rounded-lg border border-background/15 bg-background/5 py-1 text-xs tabular-nums outline-none",
  "data-[used=true]:bg-background/15",
  "data-[selected=true]:border-primary data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground"
)

function isUsed(port: PortView | null) {
  return port !== null && (port.device !== "" || port.room !== "")
}

function portLabel(n: number, port: PortView | null) {
  return port ? `Port ${n}, ${port.room} ${port.jack}` : `Port ${n}, spare`
}

function PortFace({
  n,
  port,
  mini,
}: {
  n: number
  port: PortView | null
  mini: boolean
}) {
  return (
    <>
      <span>{n}</span>
      <span
        className={cn(
          "block aspect-[5/4] w-3/5 rounded-[3px] border border-background/30 bg-foreground",
          isUsed(port) && "border-background/70"
        )}
      />
      <span className="flex h-3 items-center">
        {port?.poe === true && !mini && (
          <RiFlashlightFill aria-label="PoE" className="size-3" />
        )}
      </span>
    </>
  )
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
  const dataState = { "data-selected": isSelected, "data-used": isUsed(port) }

  if (mini) {
    return (
      <div
        className={cn(
          PORT,
          "rounded-md py-0.5 text-[9px]",
          selected !== "" &&
            !isSelected &&
            "text-background/70 *:nth-2:opacity-40"
        )}
        {...dataState}
      >
        <PortFace n={n} port={port} mini />
      </div>
    )
  }

  return (
    <ItemLink
      itemKey={key}
      aria-label={portLabel(n, port)}
      aria-current={isSelected}
      className={cn(
        PORT,
        "min-h-11 hover:bg-background/25 focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.97]"
      )}
      {...dataState}
    >
      <PortFace n={n} port={port} mini={false} />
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
        "rounded-3xl bg-foreground p-3 text-background",
        mini && "pointer-events-none p-2",
        className
      )}
    >
      <ol
        className={cn(
          "grid gap-1.5",
          mini ? "grid-cols-12 gap-1" : "grid-cols-6 sm:grid-cols-12"
        )}
      >
        {numbers.map((n) => (
          <li key={n}>
            <PortCell n={n} cabinet={cabinet} selected={selected} mini={mini} />
          </li>
        ))}
      </ol>
    </div>
  )
}
