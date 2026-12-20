import { getRouteApi, useNavigate, useRouter } from "@tanstack/react-router"
import { useCallback, useMemo } from "react"

import { resolveItem } from "@/data/site-search"
import { background } from "@/lib/background"
import { useSite } from "@/lib/site-context"

const siteRoute = getRouteApi("/s/$siteId")

const opened = { inApp: false }

export function useSelection() {
  const { index } = useSite()
  const key = siteRoute.useSearch().item ?? ""
  const navigate = useNavigate()
  const router = useRouter()
  const item = useMemo(
    () => (key === "" ? null : resolveItem(index, key)),
    [index, key]
  )

  const open = useCallback(
    (next: string) => {
      if (key === "") opened.inApp = true
      background(
        navigate({
          to: ".",
          search: (prev) => ({ ...prev, item: next }),
          replace: key !== "",
          resetScroll: false,
        })
      )
    },
    [navigate, key]
  )

  const close = useCallback(() => {
    if (opened.inApp) {
      opened.inApp = false
      router.history.back()
      return
    }
    background(
      navigate({
        to: ".",
        search: ({ item: _closed, ...rest }) => rest,
        replace: true,
        resetScroll: false,
      })
    )
  }, [navigate, router])

  return { item, open, close }
}
