import { getRouteApi, useNavigate, useRouter } from "@tanstack/react-router"
import { useCallback, useMemo } from "react"

import { resolveItem } from "@/data/site-index"
import { useSite } from "@/lib/site-context"

const siteRoute = getRouteApi("/s/$siteId")

let openedInApp = false

export function markOpenedInApp() {
  openedInApp = true
}

export function useSelection() {
  const { index } = useSite()
  const { item: key } = siteRoute.useSearch()
  const navigate = useNavigate()
  const router = useRouter()
  const item = useMemo(
    () => (key ? resolveItem(index, key) : null),
    [index, key]
  )

  const open = useCallback(
    (next: string) => {
      if (!key) openedInApp = true
      void navigate({
        to: ".",
        search: (prev) => ({ ...prev, item: next }),
        replace: Boolean(key),
        resetScroll: false,
      })
    },
    [navigate, key]
  )

  const close = useCallback(() => {
    if (openedInApp) {
      openedInApp = false
      router.history.back()
      return
    }
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, item: undefined }),
      replace: true,
      resetScroll: false,
    })
  }, [navigate, router])

  return { item, open, close }
}
