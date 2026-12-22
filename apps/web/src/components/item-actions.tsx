import {
  RiCheckLine,
  RiLayoutGridLine,
  RiLinkM,
  RiRouterLine,
} from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { useMemo, useState } from "react"

import type { SiteItem } from "@workspace/core"
import { useOnDrawingPage } from "@/lib/drawing-page"
import { track } from "@/lib/analytics"
import { useMediaQuery } from "@/lib/hooks"
import { useSite } from "@/lib/site-context"

const COPIED_MS = 1800
const ACTION = buttonVariants({
  variant: "outline",
  size: "lg",
  className: "h-11",
})

function shortPath(siteId: string, item: SiteItem) {
  const key = encodeURIComponent(
    item.type === "port" ? item.key.slice(1) : item.key
  )
  return `/s/${siteId}/${item.type === "port" ? "p" : "b"}/${key}`
}

function CopyLink({ item }: { item: SiteItem }) {
  const { siteId } = useSite()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    const url = `${globalThis.location.origin}${shortPath(siteId, item)}`
    try {
      await globalThis.navigator.clipboard.writeText(url)
      track("Item link copied", {
        item: item.type === "port" ? "port" : "breaker",
      })
      setCopied(true)
      globalThis.setTimeout(() => {
        setCopied(false)
      }, COPIED_MS)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Button
      variant="outline"
      size="lg"
      className="h-11"
      onClick={() => {
        void copy()
      }}
    >
      {copied ? (
        <RiCheckLine data-icon="inline-start" />
      ) : (
        <RiLinkM data-icon="inline-start" />
      )}
      {copied ? "Link copied" : "Copy link"}
    </Button>
  )
}

export function ItemActions({ item }: { item: SiteItem }) {
  const { params } = useSite()
  const isPort = item.type === "port"
  const onPage = useOnDrawingPage(item)
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  const showSearch = useMemo(
    () => (isDesktop || isPort ? { item: item.key } : { at: item.key }),
    [isDesktop, isPort, item.key]
  )

  return (
    <div className="flex flex-wrap gap-2 border-t pt-4">
      {!onPage && (
        <Link
          to={isPort ? "/s/$siteId/ports" : "/s/$siteId/panel"}
          params={params}
          search={showSearch}
          className={ACTION}
        >
          {isPort ? (
            <RiRouterLine data-icon="inline-start" />
          ) : (
            <RiLayoutGridLine data-icon="inline-start" />
          )}
          {isPort ? "Show all ports" : "Show on panel"}
        </Link>
      )}
      <CopyLink item={item} />
    </div>
  )
}
