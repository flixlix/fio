import { thingKindLabels, thingKinds } from "@workspace/core"
import type { ThingKind } from "@workspace/core"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useMemo } from "react"

import { kindIcon } from "./breaker-editor-kinds"

export function KindToggle({
  value,
  onChange,
  size = "default",
  named = false,
}: {
  value: ThingKind | null
  onChange: (kind: ThingKind) => void
  size?: "sm" | "default"
  named?: boolean
}) {
  const selected = useMemo(() => (value === null ? [] : [value]), [value])
  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      size={size}
      deselectable={false}
      value={selected}
      onValueChange={(v) => {
        const kind = thingKinds.find((k) => k === v[0]) ?? null
        if (kind !== null) onChange(kind)
      }}
      aria-label="Kind"
      className={named ? "w-full" : ""}
    >
      {thingKinds.map((k) => {
        const Icon = kindIcon[k]
        return (
          <ToggleGroupItem
            key={k}
            value={k}
            aria-label={thingKindLabels[k]}
            title={thingKindLabels[k]}
            className={named ? "h-11 flex-1 lg:h-9" : ""}
          >
            <Icon />
            {named && thingKindLabels[k]}
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}
