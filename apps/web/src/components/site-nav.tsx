import { RiSearchLine } from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Kbd, KbdGroup } from "@workspace/ui/components/kbd"
import { cn } from "@workspace/ui/lib/utils"

import { SITE_TABS } from "@/components/site-tabs"
import { useSite } from "@/lib/site-context"

export function BottomTabs() {
  const { params } = useSite()
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {SITE_TABS.map(({ to, label, icon: Icon, activeOptions }) => (
          <li key={to}>
            <Link
              to={to}
              params={params}
              activeOptions={activeOptions}
              className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground outline-none select-none focus-visible:text-foreground data-[status=active]:text-primary-text"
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

const desktopTab = cn(
  buttonVariants({ variant: "ghost", size: "lg" }),
  "text-muted-foreground data-[status=active]:bg-muted data-[status=active]:text-foreground"
)

export function DesktopHeader() {
  const { params, index, openPalette } = useSite()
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
        {SITE_TABS.map(({ to, label, icon: Icon, activeOptions }) => (
          <Link
            key={to}
            to={to}
            params={params}
            activeOptions={activeOptions}
            className={desktopTab}
          >
            <Icon data-icon="inline-start" />
            {label}
          </Link>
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
