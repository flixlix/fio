import { Link, getRouteApi } from "@tanstack/react-router"
import type { ComponentProps } from "react"

import { markOpenedInApp } from "@/lib/selection"

const siteRoute = getRouteApi("/s/$siteId")

function withItem(item: string) {
  return ((prev: Record<string, unknown>) => ({ ...prev, item })) as never
}

export function ItemLink({
  itemKey,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, "to" | "search"> & { itemKey: string }) {
  const { item } = siteRoute.useSearch()
  return (
    <Link
      to="."
      search={withItem(itemKey)}
      replace={Boolean(item)}
      resetScroll={false}
      onClick={(event) => {
        if (!item) markOpenedInApp()
        onClick?.(event)
      }}
      {...props}
    />
  )
}
