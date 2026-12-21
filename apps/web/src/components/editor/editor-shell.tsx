import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import {
  RiArrowGoBackLine,
  RiArrowGoForwardLine,
  RiCheckLine,
  RiErrorWarningLine,
  RiLoader4Line,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import type { SaveState } from "@/lib/editor"

const saveLabels = {
  saved: { Icon: RiCheckLine, text: "Saved" },
  saving: { Icon: RiLoader4Line, text: "Saving" },
  error: { Icon: RiErrorWarningLine, text: "Not saved" },
} as const

export function HistoryButtons() {
  const { canUndo, canRedo, undo, redo } = useEditor()
  return (
    <div className="flex items-center">
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
        disabled={!canUndo}
        onClick={undo}
      >
        <RiArrowGoBackLine />
      </Button>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Redo"
        title="Redo (Ctrl+Shift+Z)"
        disabled={!canRedo}
        onClick={redo}
      >
        <RiArrowGoForwardLine />
      </Button>
    </div>
  )
}

export function SaveIndicator({ state }: { state: SaveState }) {
  const { Icon, text } = saveLabels[state]
  return (
    <output
      className={cn(
        "flex items-center gap-1 text-xs text-muted-foreground",
        state === "error" && "text-destructive"
      )}
    >
      <Icon
        aria-hidden
        className={cn("size-3.5", state === "saving" && "animate-spin")}
      />
      <span className="hidden sm:inline">{text}</span>
      <span className="sr-only sm:hidden">{text}</span>
    </output>
  )
}
