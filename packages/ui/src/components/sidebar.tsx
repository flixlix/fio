"use client"

import * as React from "react"
import { RiSideBarLine } from "@remixicon/react"
import { cn } from "cn"

import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { cssVars } from "@workspace/ui/lib/css-vars"

const SIDEBAR_KEYBOARD_SHORTCUT = "b"
const MOBILE_QUERY = "(max-width: 1023px)"

const wrapperVars = cssVars({
  "--sidebar-width": "16rem",
  "--sidebar-width-icon": "3rem",
})
const mobileVars = cssVars({ "--sidebar-width": "18rem" })

type SidebarContextProps = {
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
}

const SidebarContext = React.createContext<SidebarContextProps | null>(null)

function useSidebar() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.")
  }
  return context
}

function subscribeMobile(onChange: () => void) {
  const mql = globalThis.matchMedia(MOBILE_QUERY)
  mql.addEventListener("change", onChange)
  return () => {
    mql.removeEventListener("change", onChange)
  }
}

function useIsMobile() {
  return React.useSyncExternalStore(
    subscribeMobile,
    () => globalThis.matchMedia(MOBILE_QUERY).matches,
    () => false
  )
}

function useToggleShortcut(toggle: () => void) {
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault()
        toggle()
      }
    }
    globalThis.addEventListener("keydown", onKeyDown)
    return () => {
      globalThis.removeEventListener("keydown", onKeyDown)
    }
  }, [toggle])
}

function useSidebarState(
  defaultOpen: boolean,
  crowded: boolean
): SidebarContextProps {
  const isMobile = useIsMobile()
  const [openMobile, setOpenMobile] = React.useState(false)
  const [openAlone, setOpenAlone] = React.useState(defaultOpen)
  const [openBeside, setOpenBeside] = React.useState(false)
  const open = crowded ? openBeside : openAlone
  const setOpen = crowded ? setOpenBeside : setOpenAlone
  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile((value) => !value)
    } else {
      setOpen((value) => !value)
    }
  }, [isMobile, setOpen])
  useToggleShortcut(toggleSidebar)
  return React.useMemo(
    () => ({
      state: open ? "expanded" : "collapsed",
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [open, setOpen, isMobile, openMobile, toggleSidebar]
  )
}

function SidebarProvider({
  defaultOpen = true,
  crowded = false,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & { defaultOpen?: boolean; crowded?: boolean }) {
  const value = useSidebarState(defaultOpen, crowded)
  const merged = React.useMemo(() => ({ ...wrapperVars, ...style }), [style])
  return (
    <SidebarContext value={value}>
      <div
        data-slot="sidebar-wrapper"
        style={merged}
        className={cn("group/sidebar-wrapper flex min-h-svh w-full", className)}
        {...props}
      >
        {children}
      </div>
    </SidebarContext>
  )
}

type SidebarProps = React.ComponentProps<"nav"> & {
  label: string
  collapsible?: "offcanvas" | "icon"
}

function MobileSidebar({ label, children }: SidebarProps) {
  const { openMobile, setOpenMobile } = useSidebar()
  return (
    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
      <SheetContent
        data-sidebar="sidebar"
        data-slot="sidebar"
        data-mobile="true"
        className="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground"
        style={mobileVars}
        side="left"
      >
        <SheetTitle className="sr-only">{label}</SheetTitle>
        <SheetDescription className="sr-only">{label}</SheetDescription>
        <nav aria-label={label} className="flex h-full w-full flex-col">
          {children}
        </nav>
      </SheetContent>
    </Sheet>
  )
}

function DesktopSidebar({
  label,
  collapsible = "offcanvas",
  className,
  children,
  ...props
}: SidebarProps) {
  const { state } = useSidebar()
  return (
    <div
      className={cn(
        "group peer relative hidden w-[calc(var(--sidebar-width)+0.75rem)] shrink-0 text-sidebar-foreground transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block",
        "data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+0.75rem)] data-[collapsible=offcanvas]:w-0 data-[collapsible=offcanvas]:overflow-clip"
      )}
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-slot="sidebar"
    >
      <nav
        aria-label={label}
        data-slot="sidebar-container"
        className={cn(
          "sticky top-3 z-30 mt-3 ml-3 flex h-[calc(100svh-1.5rem)] w-(--sidebar-width) flex-col overflow-clip rounded-2xl bg-sidebar shadow-md ring-1 ring-sidebar-border transition-[width] duration-200 ease-out group-data-[collapsible=icon]:w-(--sidebar-width-icon) motion-reduce:transition-none",
          className
        )}
        {...props}
      >
        {children}
      </nav>
    </div>
  )
}

function Sidebar(props: SidebarProps) {
  const { isMobile } = useSidebar()
  if (isMobile) return <MobileSidebar {...props} />
  return <DesktopSidebar {...props} />
}

function SidebarTrigger({
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { toggleSidebar } = useSidebar()
  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-lg"
      aria-label="Toggle sidebar"
      title="Toggle sidebar (Ctrl+B)"
      className={cn(className)}
      onClick={(event, details) => {
        onClick?.(event, details)
        toggleSidebar()
      }}
      {...props}
    >
      <RiSideBarLine />
    </Button>
  )
}

function SidebarRail({ className, ...props }: React.ComponentProps<"button">) {
  const { toggleSidebar } = useSidebar()
  return (
    <button
      type="button"
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label="Toggle sidebar"
      tabIndex={-1}
      onClick={toggleSidebar}
      title="Toggle sidebar"
      className={cn(
        "absolute inset-y-0 right-0 z-20 hidden w-3 transition-all ease-linear after:absolute after:inset-y-0 after:right-0 after:w-[2px] hover:after:bg-sidebar-border sm:flex",
        "cursor-w-resize [[data-state=collapsed]_&]:cursor-e-resize",
        className
      )}
      {...props}
    />
  )
}

function SidebarInset({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-inset"
      className={cn(
        "relative flex w-full min-w-0 flex-1 flex-col bg-background",
        className
      )}
      {...props}
    />
  )
}

export {
  Sidebar,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
}
