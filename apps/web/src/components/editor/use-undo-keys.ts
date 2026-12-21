import * as React from "react"

import { isEditableTarget, isMod } from "@/lib/hooks"

export function useUndoKeys(undo: () => void, redo: () => void) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isMod(e) || isEditableTarget(e.target)) return
      const key = e.key.toLowerCase()
      if (key === "z" && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault()
        redo()
      }
    }
    globalThis.addEventListener("keydown", onKey)
    return () => {
      globalThis.removeEventListener("keydown", onKey)
    }
  }, [undo, redo])
}
