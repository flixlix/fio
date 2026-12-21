import { unmappedSwitches } from "@workspace/core"
import type { PanelIndex } from "@workspace/core"

import { ItemLink } from "@/components/item-link"
import { Chevron } from "@/components/switch-rows"
import { useSite } from "@/lib/site-context"

export function MapNext({ panel }: { panel: PanelIndex }) {
  const { canEdit } = useSite()
  const left = unmappedSwitches(panel)
  const [next] = left
  if (!canEdit || !next) return null
  const total = panel.switches.filter((sw) => sw.type === "breaker").length
  return (
    <ItemLink
      itemKey={next.key}
      className="flex min-h-16 items-center gap-3 rounded-3xl border bg-card px-4 py-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium">
          Switch off {next.code} and see what goes dark
        </span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {total - left.length} of {total} breakers done
        </span>
      </span>
      <Chevron />
    </ItemLink>
  )
}
