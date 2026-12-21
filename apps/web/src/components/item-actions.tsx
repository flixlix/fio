import {
  RiCheckLine,
  RiLayoutGridLine,
  RiLinkM,
  RiRouterLine,
  RiSparkling2Line,
} from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo, useState } from "react"

import { itemCode } from "@workspace/core"
import type { SiteItem } from "@workspace/core"
import { useOnDrawingPage } from "@/lib/drawing-page"
import { track } from "@/lib/analytics"
import { useSite } from "@/lib/site-context"

const COPIED_MS = 1800
const ACTION = cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11")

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
      variant="ghost"
      size="lg"
      className="col-span-full h-11"
      onClick={() => {
        void copy()
      }}
    >
      {copied ? (
        <RiCheckLine data-icon="inline-start" />
      ) : (
        <RiLinkM data-icon="inline-start" />
      )}
      {copied ? "Link copied" : `Copy link to ${itemCode(item)}`}
    </Button>
  )
}

export function ItemActions({ item }: { item: SiteItem }) {
  const { params } = useSite()
  const isPort = item.type === "port"
  const onPage = useOnDrawingPage(item)
  const showSearch = useMemo(() => ({ item: item.key }), [item.key])
  const askSearch = useMemo(
    () => ({
      q: isPort
        ? `What is on ${item.key}?`
        : `What goes dark when I switch off ${item.key}?`,
    }),
    [isPort, item.key]
  )

  return (
    <div className={cn("grid gap-2", !onPage && "grid-cols-2")}>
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
          {isPort ? "Show on patch panel" : "Show on panel"}
        </Link>
      )}
      <Link
        to="/s/$siteId/ask"
        params={params}
        search={askSearch}
        className={ACTION}
      >
        <RiSparkling2Line data-icon="inline-start" />
        Ask
      </Link>
      <CopyLink item={item} />
    </div>
  )
}
