"use client"

import * as React from "react"
import * as DrawerPrimitive from "@ui-sdk/react/drawer"
import { cn } from "cn"

type SwipeDirection = "up" | "down" | "left" | "right"

type DrawerContextProps = {
  hasSnapPoints: boolean
  modal: React.ComponentProps<typeof DrawerPrimitive.Drawer>["modal"]
  showSwipeHandle: boolean
  swipeDirection: SwipeDirection
}

const DrawerContext = React.createContext<DrawerContextProps | null>(null)

const PAGE_BEHIND = { drop: 14, shrink: 0.06, radius: 12 }
const SCALE_QUERY =
  "(max-width: 1023px) and (prefers-reduced-motion: no-preference)"

const SIDES = {
  down: "bottom",
  up: "top",
  left: "left",
  right: "right",
} as const

function useDrawer() {
  const context = React.useContext(DrawerContext)

  if (!context) {
    throw new Error("useDrawer must be used within a Drawer.")
  }

  return context
}

function Drawer({
  modal = true,
  showSwipeHandle = false,
  swipeDirection = "down",
  ...props
}: Omit<React.ComponentProps<typeof DrawerPrimitive.Drawer>, "side"> & {
  showSwipeHandle?: boolean
  swipeDirection?: SwipeDirection
}) {
  const hasSnapPoints = (props.snapPoints?.length ?? 0) > 0
  const contextValue = React.useMemo(
    () => ({ hasSnapPoints, modal, showSwipeHandle, swipeDirection }),
    [hasSnapPoints, modal, showSwipeHandle, swipeDirection]
  )

  return (
    <DrawerContext.Provider value={contextValue}>
      <DrawerPrimitive.Drawer
        modal={modal}
        side={SIDES[swipeDirection]}
        driver="pointer"
        {...props}
      />
    </DrawerContext.Provider>
  )
}

function DrawerTrigger({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerTrigger>) {
  return <DrawerPrimitive.DrawerTrigger {...props} />
}

function DrawerClose({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerClose>) {
  return <DrawerPrimitive.DrawerClose {...props} />
}

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerBackdrop>) {
  return (
    <DrawerPrimitive.DrawerBackdrop
      className={cn("fixed inset-0 bg-black/40 select-none", className)}
      {...props}
    />
  )
}

function DrawerSwipeHandle({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerHandle>) {
  return (
    <DrawerPrimitive.DrawerHandle
      aria-label="Resize"
      className={cn(
        "relative z-10 flex shrink-0 cursor-grab group-data-[swipe-axis=x]/drawer-popup:h-full group-data-[swipe-axis=x]/drawer-popup:w-3 group-data-[swipe-axis=x]/drawer-popup:items-center group-data-[swipe-axis=y]/drawer-popup:h-3 group-data-[swipe-axis=y]/drawer-popup:w-full group-data-[swipe-axis=y]/drawer-popup:justify-center group-data-[swipe-direction=down]/drawer-popup:items-end group-data-[swipe-direction=left]/drawer-popup:order-last group-data-[swipe-direction=left]/drawer-popup:justify-start group-data-[swipe-direction=right]/drawer-popup:justify-end group-data-[swipe-direction=up]/drawer-popup:order-last group-data-[swipe-direction=up]/drawer-popup:items-start after:block after:shrink-0 after:rounded-full after:bg-muted group-data-[swipe-axis=x]/drawer-popup:after:h-[100px] group-data-[swipe-axis=x]/drawer-popup:after:w-1.5 group-data-[swipe-axis=y]/drawer-popup:after:h-1.5 group-data-[swipe-axis=y]/drawer-popup:after:w-[100px] active:cursor-grabbing",
        className
      )}
      {...props}
    />
  )
}

function pagesBehind() {
  if (!matchMedia(SCALE_QUERY).matches) return []
  return [...document.querySelectorAll<HTMLElement>("[data-drawer-page]")].map(
    (page) => ({ page, top: -page.getBoundingClientRect().top })
  )
}

function scalePageBehind(marker: HTMLSpanElement | null) {
  const sheet = marker?.closest("[data-swipe-axis]")
  const pages = pagesBehind()
  const { body } = document
  let frame = 0
  let last = -1
  const follow = (popup: Element) => {
    const open = Number(
      getComputedStyle(popup).getPropertyValue("--drawer-progress")
    )
    if (open !== last) {
      for (const { page, top } of pages) {
        page.style.transformOrigin = `50% ${top}px`
        page.style.transform = `translateY(${open * PAGE_BEHIND.drop}px) scale(${1 - open * PAGE_BEHIND.shrink})`
        page.style.clipPath = `inset(${top}px 0 calc(100% - ${top}px - 100lvh) round ${open * PAGE_BEHIND.radius}px)`
      }
    }
    last = open
    frame = requestAnimationFrame(() => {
      follow(popup)
    })
  }
  if (sheet && pages.length > 0) {
    body.style.backgroundColor = "black"
    follow(sheet)
  }
  return () => {
    cancelAnimationFrame(frame)
    body.style.backgroundColor = ""
    for (const { page } of pages) {
      page.style.transformOrigin = ""
      page.style.transform = ""
      page.style.clipPath = ""
    }
  }
}

function DrawerContent({
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof DrawerPrimitive.DrawerContent>,
  "children"
> & {
  children?: React.ReactNode
}) {
  const { hasSnapPoints, modal, showSwipeHandle, swipeDirection } = useDrawer()
  const swipeAxis =
    swipeDirection === "down" || swipeDirection === "up" ? "y" : "x"

  return (
    <>
      {modal === true && <DrawerOverlay />}
      <DrawerPrimitive.DrawerContent
        data-swipe-axis={swipeAxis}
        data-swipe-direction={swipeDirection}
        data-snap-points={hasSnapPoints}
        className={cn(
          "group/drawer-popup relative flex max-h-(--drawer-content-max-height,none) min-h-0 flex-col rounded-[min(var(--radius-4xl),24px)] border border-popover bg-popover text-sm text-popover-foreground shadow-xl outline-none [--drawer-bleed-background:transparent] [--drawer-inset:--spacing(2)] [--drawer-stacked-shadow:0_-20px_25px_-5px_rgb(0_0_0/0.1),0_-8px_10px_-6px_rgb(0_0_0/0.1)] data-nested-open:overflow-hidden data-nested-open:brightness-95 data-[swipe-axis=x]:h-full data-[swipe-axis=x]:w-3/4 data-[swipe-axis=x]:flex-row data-[swipe-axis=y]:w-full data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-6rem)] data-[swipe-direction=down]:rounded-b-none data-[swipe-direction=down]:border-b-0 data-[swipe-direction=down]:after:absolute data-[swipe-direction=down]:after:inset-x-0 data-[swipe-direction=down]:after:top-full data-[swipe-direction=down]:after:h-[50vh] data-[swipe-direction=down]:after:bg-popover data-[swipe-direction=down]:data-nested-drawer-open:shadow-(--drawer-stacked-shadow) data-[swipe-axis=x]:sm:max-w-sm dark:border-border",
          className
        )}
        {...props}
      >
        {modal === true && <span ref={scalePageBehind} hidden />}
        {showSwipeHandle && <DrawerSwipeHandle />}
        <div
          data-slot="drawer-content"
          className="flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain rounded-[inherit] transition-opacity duration-300 ease-[cubic-bezier(0.45,1.005,0,1.005)] select-text group-data-dragging/drawer-popup:select-none group-data-nested-open/drawer-popup:opacity-0"
        >
          {children}
        </div>
      </DrawerPrimitive.DrawerContent>
    </>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex shrink-0 flex-col gap-0.5 p-4 pb-0 group-data-[swipe-axis=y]/drawer-popup:text-center md:gap-1.5 md:text-left",
        className
      )}
      {...props}
    />
  )
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn("mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0", className)}
      {...props}
    />
  )
}

function DrawerTitle({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerTitle>) {
  return (
    <DrawerPrimitive.DrawerTitle
      className={cn(
        "font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerDescription>) {
  return (
    <DrawerPrimitive.DrawerDescription
      className={cn("text-sm text-balance text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Drawer,
  DrawerOverlay,
  DrawerSwipeHandle,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
}
