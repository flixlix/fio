import { RiCloseLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import type { PanelSwitch } from "@workspace/core"
import { useEffect, useEffectEvent, useState } from "react"
import type { ElementType } from "react"

import { ItemDetails } from "@/components/item-details"
import { PhonePickBar } from "@/components/panel-page/panel-relation"
import { SwitchForm } from "@/components/panel-page/switch-form"
import { useOnDrawingPage } from "@/lib/drawing-page"
import { useMaybePanelFeeds } from "@/lib/panel-feeds"
import { usePanelMode } from "@/lib/panel-page"
import { usePanelPeek } from "@/lib/panel-peek"
import { useSelection } from "@/lib/selection"
import { useSite } from "@/lib/site-context"

function Details({
  item,
  things,
  title = "h2",
}: {
  item: PanelSwitch
  things: readonly string[]
  title?: ElementType
}) {
  const { editing } = usePanelMode()
  if (editing) {
    return <SwitchForm key={item.id} sw={item} title={title} />
  }
  return <ItemDetails item={item} things={things} title={title} />
}

function usePicking() {
  return (useMaybePanelFeeds()?.feeding.mode ?? null) !== null
}

function useFollowRenamed(item: PanelSwitch | null) {
  const { index } = useSite()
  const { open } = useSelection()
  const [seen, setSeen] = useState({ key: "", id: "" })
  if (item && item.key !== seen.key) {
    setSeen({ key: item.key, id: item.id })
  }
  const key = index.switches.find((sw) => sw.id === seen.id)?.key ?? ""
  const renamed = seen.key !== "" && key !== "" && key !== seen.key
  useEffect(() => {
    if (renamed && !item) open(key)
  }, [renamed, item, key, open])
}

export function DetailsDrawer() {
  const { item, things, close } = useSelection()
  const picking = usePicking()
  useFollowRenamed(item)
  const [shown, setShown] = useState({ item, things })
  if (item && (item !== shown.item || things !== shown.things)) {
    setShown({ item, things })
  }

  return (
    <>
      <Drawer
        open={Boolean(item) && !picking}
        onOpenChange={(open) => {
          if (!open && !picking) close()
        }}
        showSwipeHandle
      >
        <DrawerContent
          initialFocus="content"
          className="pb-[env(safe-area-inset-bottom)]"
        >
          <DrawerDescription className="sr-only">
            Details for the selected switch
          </DrawerDescription>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-6">
            {shown.item && (
              <Details
                item={shown.item}
                things={shown.things}
                title={DrawerTitle}
              />
            )}
          </div>
        </DrawerContent>
      </Drawer>
      {picking && item && <PhonePickBar sw={item} />}
    </>
  )
}

function usePaneItem() {
  const { index } = useSite()
  const { item, things } = useSelection()
  const { peekedId } = usePanelPeek()
  const { editing } = usePanelMode()
  const onPanel = useOnDrawingPage()
  const peek =
    onPanel && !editing ? index.switches.find((sw) => sw.id === peekedId) : null
  return { item: item ?? peek ?? null, things, pinned: item !== null, onPanel }
}

function PaneHint() {
  const { editing } = usePanelMode()
  return (
    <p className="text-muted-foreground">
      {editing
        ? "Click a switch to change it."
        : "Point at a switch to see what it turns off. Click to keep it open."}
    </p>
  )
}

function useCloseOnEscape(enabled: boolean, close: () => void) {
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented) return
    if (!enabled) return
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
}

export function DetailsPane() {
  const { item: selected, open, close } = useSelection()
  const picking = usePicking()
  const { item, things, pinned, onPanel } = usePaneItem()
  useFollowRenamed(selected)
  useCloseOnEscape(pinned && !picking, close)

  if (!item && !onPanel) return null
  return (
    <aside
      key={item?.key ?? ""}
      aria-label="Details"
      onPointerDownCapture={() => {
        if (item && !pinned) open(item.key)
      }}
      className="sticky top-16 hidden h-[calc(100svh-4rem)] w-80 shrink-0 overflow-y-auto border-l bg-background lg:block xl:w-96"
    >
      <div className="relative p-6 pb-32">
        {pinned && (
          <Button
            variant="ghost"
            size="icon-lg"
            className="absolute top-4 right-4"
            aria-label="Close details"
            onClick={close}
          >
            <RiCloseLine />
          </Button>
        )}
        {item ? <Details item={item} things={things} /> : <PaneHint />}
      </div>
    </aside>
  )
}
