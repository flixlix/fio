import * as React from "react"
import type { Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import type { SetupDraft } from "@/components/setup/use-setup-draft"

const maxWidth = 4
const clicked = { animate: true }
const widths = Array.from({ length: maxWidth }, (_, i) => i + 1)

export function SetupInspector({ setup }: { setup: SetupDraft }) {
  const { draft, reshape, drop } = setup
  const sw: Switch | undefined = draft.panel.switches.find(
    (m) => m.id === draft.selectedId
  )
  const widthValue = React.useMemo(() => [String(sw?.slots ?? "")], [sw?.slots])
  if (!sw) {
    return (
      <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
        Click a switch on the panel to set its width.
      </p>
    )
  }
  return (
    <section
      aria-label={`${sw.code} details`}
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4"
    >
      <h2 className="font-semibold text-primary tabular-nums">{sw.code}</h2>
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm">Slots it takes</span>
        <ToggleGroup
          variant="outline"
          deselectable={false}
          value={widthValue}
          onValueChange={(v) => {
            const slots = Number(v[0])
            if (slots > 0 && slots !== sw.slots) {
              reshape({ id: sw.id, slots }, clicked)
            }
          }}
          aria-label="Width in slots"
        >
          {widths.map((w) => (
            <ToggleGroupItem key={w} value={String(w)} className="w-10">
              {w}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <Button
        variant="ghost"
        className="self-start"
        onClick={() => {
          drop(sw.id)
        }}
      >
        Leave this slot empty
      </Button>
    </section>
  )
}
