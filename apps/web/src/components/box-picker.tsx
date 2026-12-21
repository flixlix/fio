import { Link } from "@tanstack/react-router"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"

import { useSite } from "@/lib/site-context"

const TAB = cn(
  "flex min-h-10 flex-1 items-center justify-center rounded-xl px-3 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none",
  "focus-visible:ring-3 focus-visible:ring-ring/50",
  "aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-xs"
)

type Box = { id: string; name: string; kind: "panel" | "cabinet" }

function BoxTab({ box, current }: { box: Box; current: boolean }) {
  const { params } = useSite()
  const search = useMemo(() => ({ box: box.id }), [box.id])
  return (
    <li className="flex flex-1">
      <Link
        to={box.kind === "panel" ? "/s/$siteId/panel" : "/s/$siteId/ports"}
        params={params}
        search={search}
        replace
        aria-current={current ? "page" : false}
        className={TAB}
      >
        {box.name}
      </Link>
    </li>
  )
}

export function BoxPicker({ current }: { current: string }) {
  const { index } = useSite()
  const boxes = useMemo<Box[]>(
    () => [
      ...index.panels.map(({ panel }) => ({
        id: panel.id,
        name: panel.name,
        kind: "panel" as const,
      })),
      ...index.cabinets.map(({ cabinet }) => ({
        id: cabinet.id,
        name: cabinet.name,
        kind: "cabinet" as const,
      })),
    ],
    [index]
  )
  if (boxes.length < 2) return null
  return (
    <nav aria-label="Panels and cabinets" className="lg:hidden">
      <ul className="flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-2xl bg-muted p-1">
        {boxes.map((box) => (
          <BoxTab key={box.id} box={box} current={box.id === current} />
        ))}
      </ul>
    </nav>
  )
}
