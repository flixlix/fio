import { RiCheckLine, RiLayoutGridLine, RiLinkM } from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { useMemo, useState } from "react"

import { toHomePath } from "@workspace/core"
import type { PanelSwitch } from "@workspace/core"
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

function CopyLink({ itemKey }: { itemKey: string }) {
  const { siteId } = useSite()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    const url = `${globalThis.location.origin}${toHomePath(`/s/${siteId}`)}/b/${encodeURIComponent(itemKey)}`
    try {
      await globalThis.navigator.clipboard.writeText(url)
      track("Item link copied", { item: "breaker" })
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

export function ItemActions({ item }: { item: PanelSwitch }) {
  const { params } = useSite()
  const onPage = useOnDrawingPage()
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  const showSearch = useMemo(
    () => (isDesktop ? { item: item.key } : { at: item.key }),
    [isDesktop, item.key]
  )

  return (
    <div className="flex flex-wrap gap-2 border-t pt-4">
      {!onPage && (
        <Link
          to="/s/$siteId/panel"
          params={params}
          search={showSearch}
          className={ACTION}
        >
          <RiLayoutGridLine data-icon="inline-start" />
          Show on panel
        </Link>
      )}
      <CopyLink itemKey={item.key} />
    </div>
  )
}
