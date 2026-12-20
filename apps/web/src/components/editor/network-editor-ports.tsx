import type { Cabinet, Port, RoomRef } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { RiFlashlightFill } from "@remixicon/react"

import { portInUse } from "./network-editor-port-state"

function PortTile({
  n,
  port,
  room,
  pressed,
  onToggle,
}: {
  n: number
  port: Port | undefined
  room: string
  pressed: boolean
  onToggle: () => void
}) {
  const inUse = portInUse(port)
  const device = port?.device ?? ""
  const poe = port?.poe === true
  const label = [`Port ${n}`, room, device, poe ? "PoE" : ""]
    .filter((part) => part !== "")
    .join(", ")
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        "flex aspect-[3/4] w-full flex-col items-center justify-between rounded-lg border border-border bg-background/60 px-0.5 py-1 text-[11px] text-muted-foreground tabular-nums transition outline-none focus-visible:ring-3 focus-visible:ring-ring/60 aria-pressed:ring-2 aria-pressed:ring-primary",
        inUse && "bg-card text-foreground shadow-xs"
      )}
    >
      <span className="font-semibold">{n}</span>
      <span
        aria-hidden
        className={cn(
          "h-3 w-4/6 rounded-sm border border-border bg-muted",
          inUse && "border-primary"
        )}
      />
      <span className="flex w-full items-center justify-center gap-0.5 truncate text-[9px] leading-3">
        {poe && (
          <RiFlashlightFill
            className="size-2.5 shrink-0 text-primary"
            aria-hidden
          />
        )}
        <span className="truncate">{room === "" ? device : room}</span>
      </span>
    </button>
  )
}

export function PortGrid({
  cabinet,
  portByN,
  rooms,
  current,
  onSelect,
}: {
  cabinet: Cabinet
  portByN: Map<number, Port>
  rooms: Map<string, RoomRef>
  current: number | null
  onSelect: (n: number | null) => void
}) {
  const used = cabinet.ports.filter((p) => portInUse(p)).length
  const numbers = Array.from({ length: cabinet.portCount }, (_, i) => i + 1)
  return (
    <div className="rounded-3xl bg-muted p-2 sm:p-3">
      <p className="px-1 pb-2 text-xs text-muted-foreground">
        {cabinet.name} · {used} of {cabinet.portCount} in use
      </p>
      <ul
        className="grid grid-cols-6 gap-1 sm:grid-cols-12"
        aria-label="Patch ports"
      >
        {numbers.map((n) => {
          const port = portByN.get(n)
          return (
            <li key={n}>
              <PortTile
                n={n}
                port={port}
                room={rooms.get(port?.roomId ?? "")?.room.name ?? ""}
                pressed={current === n}
                onToggle={() => {
                  onSelect(current === n ? null : n)
                }}
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
