import { RiCloseLine, RiCursorLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useEffect, useRef, useState } from "react"

import { ItemDetails } from "@/components/item-details"
import { useSelection } from "@/lib/selection"

export function DetailsDrawer() {
  const { item, close } = useSelection()
  const [shown, setShown] = useState(item)
  if (item && item !== shown) setShown(item)

  return (
    <Drawer
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) close()
      }}
      showSwipeHandle
    >
      <DrawerContent
        initialFocus="content"
        className="pb-[env(safe-area-inset-bottom)]"
      >
        <DrawerDescription className="sr-only">
          Details for the selected breaker or port
        </DrawerDescription>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-6">
          {shown && <ItemDetails item={shown} title={DrawerTitle} />}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

export function DetailsPane() {
  const { item, close } = useSelection()
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!item) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      const { target } = event
      if (target instanceof Element && target.closest("dialog, [popover]"))
        return
      close()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [item, close])

  useEffect(() => {
    ref.current?.scrollTo({ top: 0 })
  }, [item?.key])

  return (
    <aside
      ref={ref}
      aria-label="Details"
      className="sticky top-16 hidden h-[calc(100svh-4rem)] overflow-y-auto border-l bg-background lg:block"
    >
      {item ? (
        <div className="relative p-6">
          <Button
            variant="ghost"
            size="icon-lg"
            className="absolute top-4 right-4"
            aria-label="Close details"
            onClick={close}
          >
            <RiCloseLine />
          </Button>
          <ItemDetails item={item} />
        </div>
      ) : (
        <Empty className="h-full">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RiCursorLine />
            </EmptyMedia>
            <EmptyTitle>Pick a breaker or port</EmptyTitle>
            <EmptyDescription>
              Its details show up here. Use the arrow keys on the panel, or
              press ⌘K to search.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </aside>
  )
}
