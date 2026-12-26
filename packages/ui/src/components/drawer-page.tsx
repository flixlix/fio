"use client"

import * as React from "react"
import * as DrawerPrimitive from "@ui-sdk/react/drawer"

const RECEDE_QUERY =
  "(max-width: 1023px) and (prefers-reduced-motion: no-preference)"
const PAGE_SELECTOR = "[data-drawer-page]"
const BACKGROUND = "background-color"

const receding = {
  transform: ["none", "translateY(14px) scale(0.94)"],
}

type DrawerStage = {
  controller: DrawerPrimitive.DrawerController
  recedes: boolean
}

const DrawerStageContext = React.createContext<DrawerStage | null>(null)

function subscribeRecede(onChange: () => void) {
  const mql = globalThis.matchMedia(RECEDE_QUERY)
  mql.addEventListener("change", onChange)
  return () => {
    mql.removeEventListener("change", onChange)
  }
}

function DrawerPageProvider({ children }: { children: React.ReactNode }) {
  const controller = React.useMemo(
    () => DrawerPrimitive.createDrawerController(),
    []
  )
  const recedes = React.useSyncExternalStore(
    subscribeRecede,
    () => globalThis.matchMedia(RECEDE_QUERY).matches,
    () => false
  )
  const stage = React.useMemo(
    () => ({ controller, recedes }),
    [controller, recedes]
  )
  return <DrawerStageContext value={stage}>{children}</DrawerStageContext>
}

function DrawerPage(
  props: React.ComponentProps<typeof DrawerPrimitive.DrawerOutlet>
) {
  const stage = React.useContext(DrawerStageContext)
  if (!stage) {
    throw new Error("DrawerPage must be used within a DrawerPageProvider.")
  }
  return (
    <DrawerPrimitive.DrawerOutlet
      data-drawer-page=""
      controller={stage.controller}
      {...(stage.recedes ? { keyframes: receding } : {})}
      {...props}
    />
  )
}

function frameVisiblePart(page: HTMLElement) {
  const top = `${-page.getBoundingClientRect().top}px`
  page.style.transformOrigin = `50% ${top}`
  page.style.clipPath = `inset(${top} 0 calc(100% - ${top} - 100lvh) 0 round calc(var(--drawer-progress) * 12px))`
  return () => {
    page.style.removeProperty("transform-origin")
    page.style.removeProperty("clip-path")
  }
}

function DrawerPageFrame() {
  React.useLayoutEffect(() => {
    const { body } = document
    const restores = [
      ...document.querySelectorAll<HTMLElement>(PAGE_SELECTOR),
    ].map((page) => frameVisiblePart(page))
    body.style.setProperty(BACKGROUND, "black")
    return () => {
      for (const restore of restores) restore()
      body.style.removeProperty(BACKGROUND)
    }
  }, [])
  return null
}

export { DrawerPage, DrawerPageFrame, DrawerPageProvider, DrawerStageContext }
