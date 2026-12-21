import * as React from "react"
import { switchTypeLabels, switchTypes } from "@workspace/core"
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
  const typeValue = React.useMemo(() => [sw?.type ?? ""], [sw?.type])
  const widthValue = React.useMemo(() => [String(sw?.slots ?? "")], [sw?.slots])
  if (!sw) {
    return (
      <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
        Click a switch on the panel that isn&apos;t a breaker, or is wider than
        one slot.
      </p>
    )
  }
  return (
    <section
      aria-label={`${sw.code} details`}
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4"
    >
      <h2 className="font-semibold">
        <span className="text-primary tabular-nums">{sw.code}</span> is a…
      </h2>
      <ToggleGroup
        variant="outline"
        deselectable={false}
        value={typeValue}
        onValueChange={(v) => {
          const type = switchTypes.find((t) => t === v[0])
          if (type && type !== sw.type) reshape({ id: sw.id, type }, clicked)
        }}
        aria-label="Type"
        className="flex-wrap"
      >
        {switchTypes.map((t) => (
          <ToggleGroupItem key={t} value={t}>
            {switchTypeLabels[t]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm">Width</span>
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
