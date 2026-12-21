import { RiMenuLine, RiSearchLine } from "@remixicon/react"
import { Link, useLocation } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Kbd, KbdGroup } from "@workspace/ui/components/kbd"
import { SidebarTrigger, useSidebar } from "@workspace/ui/components/sidebar"

import { PHONE_TABS } from "@/components/site-tabs"
import { useSite } from "@/lib/site-context"

const PANEL_PATH = /^\/s\/[^/]+\/(?:panel|ports)/u
const FIND_PATH = /^\/s\/[^/]+\/?$/u

export function BottomTabs() {
  const { params } = useSite()
  const pathname = useLocation({ select: (l) => l.pathname })
  const current = PANEL_PATH.test(pathname) ? "/s/$siteId/panel" : "/s/$siteId"
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-2">
        {PHONE_TABS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              params={params}
              aria-current={to === current ? "page" : false}
              className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground outline-none select-none focus-visible:text-foreground aria-[current=page]:text-foreground"
            >
              <Icon aria-hidden className="size-6" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function MobileHeader() {
  const { index } = useSite()
  const { toggleSidebar } = useSidebar()
  const onFind = useLocation({ select: (l) => FIND_PATH.test(l.pathname) })
  return (
    <header className="sticky top-0 z-20 flex min-h-14 items-center gap-2 bg-background/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-lg lg:hidden">
      <span className="min-w-0 flex-1 truncate text-sm font-medium">
        {!onFind && index.name}
      </span>
      <Button
        variant="ghost"
        size="lg"
        className="-mr-3 h-11"
        onClick={toggleSidebar}
      >
        <RiMenuLine data-icon="inline-start" />
        Menu
      </Button>
    </header>
  )
}

export function DesktopHeader() {
  const { index, openPalette } = useSite()
  return (
    <header className="sticky top-0 z-20 hidden h-16 items-center gap-3 border-b bg-background/90 px-6 backdrop-blur-lg lg:flex">
      <SidebarTrigger className="-ml-2" />
      <span className="min-w-0 truncate text-sm text-muted-foreground">
        {index.name}
      </span>
      <Button
        variant="outline"
        size="lg"
        className="ml-auto w-64 justify-start text-muted-foreground"
        onClick={openPalette}
      >
        <RiSearchLine data-icon="inline-start" />
        Search switches, rooms…
        <KbdGroup className="ml-auto">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>
    </header>
  )
}
