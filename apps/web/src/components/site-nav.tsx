import {
  RiHome4Line,
  RiLayoutGridLine,
  RiRouterLine,
  RiSearchLine,
  RiSparkling2Line,
} from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import type { RemixiconComponentType } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import { Kbd, KbdGroup } from "@workspace/ui/components/kbd"

import { useSite } from "@/lib/site-context"

type Tab = {
  to:
    | "/s/$siteId"
    | "/s/$siteId/panel"
    | "/s/$siteId/rooms"
    | "/s/$siteId/ports"
    | "/s/$siteId/ask"
  label: string
  icon: RemixiconComponentType
  exact?: boolean
}

export const TABS: Tab[] = [
  { to: "/s/$siteId", label: "Find", icon: RiSearchLine, exact: true },
  { to: "/s/$siteId/panel", label: "Panel", icon: RiLayoutGridLine },
  { to: "/s/$siteId/rooms", label: "Rooms", icon: RiHome4Line },
  { to: "/s/$siteId/ports", label: "Ports", icon: RiRouterLine },
  { to: "/s/$siteId/ask", label: "Ask", icon: RiSparkling2Line },
]

export function BottomTabs() {
  const { siteId } = useSite()
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map(({ to, label, icon: Icon, exact }) => (
          <li key={to}>
            <Link
              to={to}
              params={{ siteId }}
              activeOptions={{ exact, includeSearch: false }}
              className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground outline-none select-none focus-visible:text-foreground data-[status=active]:text-primary"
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
  return (
    <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 bg-background/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-lg lg:hidden">
      <Link to="/" className="text-sm font-semibold tracking-tight">
        fio
      </Link>
      <span className="truncate text-sm text-muted-foreground">
        {index.name}
      </span>
    </header>
  )
}

export function DesktopHeader() {
  const { siteId, index, openPalette } = useSite()
  return (
    <header className="sticky top-0 z-20 hidden h-16 items-center gap-6 border-b bg-background/90 px-6 backdrop-blur-lg lg:flex">
      <div className="flex min-w-0 items-baseline gap-3">
        <Link to="/" className="font-semibold tracking-tight">
          fio
        </Link>
        <span className="truncate text-sm text-muted-foreground">
          {index.name}
        </span>
      </div>
      <nav aria-label="Sections" className="flex items-center gap-1">
        {TABS.map(({ to, label, icon: Icon, exact }) => (
          <Button
            key={to}
            variant="ghost"
            size="lg"
            className="text-muted-foreground data-[status=active]:bg-muted data-[status=active]:text-foreground"
            render={
              <Link
                to={to}
                params={{ siteId }}
                activeOptions={{ exact, includeSearch: false }}
              />
            }
          >
            <Icon data-icon="inline-start" />
            {label}
          </Button>
        ))}
      </nav>
      <Button
        variant="outline"
        size="lg"
        className="ml-auto w-64 justify-start text-muted-foreground"
        onClick={openPalette}
      >
        <RiSearchLine data-icon="inline-start" />
        Search breakers, rooms…
        <KbdGroup className="ml-auto">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>
    </header>
  )
}
