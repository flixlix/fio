import type { Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"

import type { Feeding } from "./use-feeding"

export function PickBar({ sw, feeding }: { sw: Switch; feeding: Feeding }) {
  const { mode, setMode } = feeding
  if (mode === null) return null
  return (
    <output className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-3 rounded-2xl border bg-popover p-3 text-sm text-popover-foreground shadow-lg lg:hidden">
      <span>
        {mode === "by"
          ? `Tap the switch that feeds ${sw.code}.`
          : `Tap everything ${sw.code} feeds.`}
      </span>
      <Button
        size="sm"
        variant={mode === "by" ? "outline" : "default"}
        onClick={() => {
          setMode(null)
        }}
      >
        {mode === "by" ? "Cancel" : "Done"}
      </Button>
    </output>
  )
}
