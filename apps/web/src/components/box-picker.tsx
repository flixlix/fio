import { Link } from "@tanstack/react-router"
import { cn } from "@workspace/ui/lib/utils"
import type { Panel } from "@workspace/core"
import { useMemo } from "react"

import { useSite } from "@/lib/site-context"

const TAB = cn(
  "flex min-h-10 flex-1 items-center justify-center rounded-xl px-3 text-sm font-medium whitespace-nowrap text-foreground/70 outline-none",
  "focus-visible:ring-3 focus-visible:ring-ring/50",
  "aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-xs"
)

function BoxTab({ panel, current }: { panel: Panel; current: boolean }) {
  const { params } = useSite()
  const search = useMemo(() => ({ box: panel.id }), [panel.id])
  return (
    <li className="flex flex-1">
      <Link
        to="/s/$siteId/panel"
        params={params}
        search={search}
        replace
        aria-current={current ? "page" : false}
        className={TAB}
      >
        {panel.name}
      </Link>
    </li>
  )
}

export function BoxPicker({ current }: { current: string }) {
  const { index } = useSite()
  if (index.panels.length < 2) return null
  return (
    <nav aria-label="Panels" className="lg:hidden">
      <ul className="flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-2xl bg-muted p-1">
        {index.panels.map(({ panel }) => (
          <BoxTab key={panel.id} panel={panel} current={panel.id === current} />
        ))}
      </ul>
    </nav>
  )
}
