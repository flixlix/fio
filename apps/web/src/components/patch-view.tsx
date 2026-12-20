import { RiFlashlightFill } from "@remixicon/react"
import { cn } from "@workspace/ui/lib/utils"

import { ItemLink } from "@/components/item-link"
import { portKey } from "@/data/site-index"
import type { CabinetIndex } from "@/data/site-index"

export function PatchView({
  cabinet,
  selectedKey,
  mini = false,
  className,
}: {
  cabinet: CabinetIndex
  selectedKey?: string | null
  mini?: boolean
  className?: string
}) {
  const numbers = Array.from({ length: cabinet.portCount }, (_, i) => i + 1)
  const selected = selectedKey?.toUpperCase()

  return (
    <div
      aria-hidden={mini || undefined}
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
        {numbers.map((n) => {
          const key = portKey(n, cabinet.ordinal)
          const port = cabinet.portByN.get(n)
          const used = Boolean(port?.device || port?.room)
          const isSelected = selected === key
          const className = cn(
            "flex aspect-[3/4] flex-col items-center justify-between rounded-lg border border-background/15 bg-background/5 py-1 text-xs tabular-nums outline-none",
            used && "bg-background/15",
            "data-[selected]:border-primary data-[selected]:bg-primary data-[selected]:text-primary-foreground",
            mini && "rounded-md py-0.5 text-[9px]",
            mini && selected && !isSelected && "opacity-40"
          )
          const content = (
            <>
              <span>{n}</span>
              <span
                className={cn(
                  "block aspect-[5/4] w-3/5 rounded-[3px] border border-background/30 bg-foreground",
                  used && "border-background/70"
                )}
              />
              <span className="flex h-3 items-center">
                {port?.poe && !mini && (
                  <RiFlashlightFill aria-label="PoE" className="size-3" />
                )}
              </span>
            </>
          )
          const state = { "data-selected": isSelected ? "" : undefined }
          return (
            <li key={n}>
              {mini ? (
                <div className={className} {...state}>
                  {content}
                </div>
              ) : (
                <ItemLink
                  itemKey={key}
                  aria-label={`Port ${n}${port ? `, ${port.room} ${port.jack}` : ", spare"}`}
                  aria-current={isSelected ? "true" : undefined}
                  className={cn(
                    className,
                    "min-h-11 hover:bg-background/25 focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.97]"
                  )}
                  {...state}
                >
                  {content}
                </ItemLink>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
