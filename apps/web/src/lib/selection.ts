import { getRouteApi, useNavigate, useRouter } from "@tanstack/react-router"
import { useCallback, useMemo } from "react"

import { resolveSwitch } from "@workspace/core"
import { useSite } from "@/lib/site-context"

const siteRoute = getRouteApi("/s/$siteId")

const opened = { inApp: false }

export function keepOpenOnBack() {
  opened.inApp = false
}

export const NO_THINGS: readonly string[] = []

type ItemSearch = { item?: string; for?: string }

export function withItem<T extends ItemSearch>(
  { for: _previous, ...prev }: T,
  item: string,
  things: readonly string[]
) {
  return {
    ...prev,
    item,
    ...(things.length > 0 ? { for: things.join(",") } : {}),
  }
}

export function useSelection() {
  const { index } = useSite()
  const search = siteRoute.useSearch()
  const key = search.item ?? ""
  const picked = search.for ?? ""
  const navigate = useNavigate()
  const router = useRouter()
  const item = useMemo(
    () => (key === "" ? null : resolveSwitch(index, key)),
    [index, key]
  )

  const things = useMemo(
    () => (picked === "" ? NO_THINGS : picked.split(",")),
    [picked]
  )

  const open = useCallback(
    (next: string, nextThings: readonly string[] = NO_THINGS) => {
      if (key === "") opened.inApp = true
      void navigate({
        to: ".",
        search: (prev) => withItem(prev, next, nextThings),
        replace: key !== "",
        resetScroll: false,
      })
    },
    [navigate, key]
  )

  const close = useCallback(() => {
    if (opened.inApp) {
      opened.inApp = false
      router.history.back()
      return
    }
    void navigate({
      to: ".",
      search: ({ item: _closed, for: _things, ...rest }) => rest,
      replace: true,
      resetScroll: false,
    })
  }, [navigate, router])

  return { item, things, open, close }
}
