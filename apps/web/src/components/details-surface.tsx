import { RiCloseLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import { useSidebar } from "@workspace/ui/components/sidebar"
import { useEffect, useEffectEvent, useState } from "react"

import { ItemDetails } from "@/components/item-details"
import { useMediaQuery } from "@/lib/hooks"
import { useSelection } from "@/lib/selection"

export function DetailsDrawer() {
  const { item, things, close } = useSelection()
  const [shown, setShown] = useState({ item, things })
  if (item && (item !== shown.item || things !== shown.things)) {
    setShown({ item, things })
  }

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
          Details for the selected switch or port
        </DrawerDescription>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-6">
          {shown.item && (
            <ItemDetails
              item={shown.item}
              things={shown.things}
              title={DrawerTitle}
            />
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

export function DetailsPane() {
  const { item, things, close } = useSelection()
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (!item || event.key !== "Escape" || event.defaultPrevented) return
    const { target } = event
    if (target instanceof Element && target.closest("dialog, [popover]")) return
    close()
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      onEscape(event)
    }
    globalThis.addEventListener("keydown", listener)
    return () => {
      globalThis.removeEventListener("keydown", listener)
    }
  }, [])

  if (!item) return null
  return (
    <aside
      key={item.key}
      aria-label="Details"
      className="sticky top-16 hidden h-[calc(100svh-4rem)] w-80 shrink-0 overflow-y-auto border-l bg-background lg:block xl:w-96"
    >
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
        <ItemDetails item={item} things={things} />
      </div>
    </aside>
  )
}

export function RoomForDetails() {
  const { item } = useSelection()
  const { setOpen } = useSidebar()
  const narrow = useMediaQuery("(min-width: 1024px) and (max-width: 1535px)")
  const crowded = narrow && item !== null
  useEffect(() => {
    if (!crowded) return () => false
    setOpen(false)
    return () => {
      setOpen(true)
    }
  }, [crowded, setOpen])
  return null
}
