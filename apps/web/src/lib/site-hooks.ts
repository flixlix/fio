import { useEffect } from "react"
import type { Dispatch, SetStateAction } from "react"

import { isEditableTarget, isMod } from "@/lib/hooks"

export function usePaletteShortcuts(
  setOpen: Dispatch<SetStateAction<boolean>>
) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isMod(event) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((open) => !open)
      } else if (event.key === "/" && !isEditableTarget(event.target)) {
        event.preventDefault()
        setOpen(true)
      }
    }
    globalThis.addEventListener("keydown", onKey)
    return () => {
      globalThis.removeEventListener("keydown", onKey)
    }
  }, [setOpen])
}
