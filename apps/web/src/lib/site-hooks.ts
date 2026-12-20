import { useRouter } from "@tanstack/react-router"
import { useEffect } from "react"
import type { Dispatch, SetStateAction } from "react"

import { background } from "@/lib/background"
import { isEditableTarget, isMod } from "@/lib/hooks"
import { getRepository } from "@/lib/repository"

export function useSiteRefresh(siteId: string) {
  const router = useRouter()
  useEffect(
    () =>
      getRepository().subscribe((event) => {
        const id = event.type === "saved" ? event.site.id : event.siteId
        if (id === siteId) background(router.invalidate())
      }),
    [router, siteId]
  )
}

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
