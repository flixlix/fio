import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { RiArrowLeftLine, RiArrowUpDownLine } from "@remixicon/react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { useSidebar } from "@workspace/ui/components/sidebar"
import {
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar-menu"

import { BrandGlyph, NetworkGlyph } from "@/components/brand-mark"
import { sideOrder, sides, toSide } from "@/components/site-sidebar/sides"
import type { Side } from "@/components/site-sidebar/sides"

const glyphs: Record<Side, typeof BrandGlyph> = {
  panel: BrandGlyph,
  network: NetworkGlyph,
}

function useGoToSide(siteId: string, editing: boolean) {
  const navigate = useNavigate()
  const { setOpenMobile } = useSidebar()
  return React.useCallback(
    (value: string) => {
      const side = toSide(value)
      setOpenMobile(false)
      if (editing) {
        void navigate({
          to: "/edit/$siteId",
          params: { siteId },
          search: { tab: side === "network" ? "network" : "describe" },
        })
      } else {
        void navigate({ to: sides[side].home, params: { siteId } })
      }
    },
    [navigate, setOpenMobile, siteId, editing]
  )
}

function SideTrigger({ side, siteName }: { side: Side; siteName: string }) {
  const Glyph = glyphs[side]
  const render = React.useCallback(
    (props: React.ComponentProps<"button">) => (
      <SidebarMenuButton
        tooltip={sides[side].name}
        className="h-12 group-data-[collapsible=icon]:p-0! aria-expanded:bg-sidebar-accent [&_svg]:size-auto"
        {...props}
      >
        <Glyph className="size-8 shrink-0" />
        <span className="grid min-w-0 flex-1 leading-tight">
          <span className="truncate font-medium">{sides[side].name}</span>
          <span className="truncate text-xs text-sidebar-foreground/70">
            {siteName}
          </span>
        </span>
        <RiArrowUpDownLine aria-hidden className="ml-auto size-4!" />
      </SidebarMenuButton>
    ),
    [Glyph, side, siteName]
  )
  return <DropdownMenuTrigger render={render} />
}

function SideOption({ side }: { side: Side }) {
  const Glyph = glyphs[side]
  return (
    <DropdownMenuRadioItem value={side} className="gap-2 p-2 pr-8">
      <Glyph className="size-6 shrink-0" />
      {sides[side].name}
    </DropdownMenuRadioItem>
  )
}

export function SideSwitcher({
  siteId,
  siteName,
  side,
  editing,
}: {
  siteId: string
  siteName: string
  side: Side
  editing: boolean
}) {
  const { isMobile } = useSidebar()
  const goTo = useGoToSide(siteId, editing)
  const navigate = useNavigate()
  const allSites = React.useCallback(() => {
    void navigate({ to: "/" })
  }, [navigate])
  return (
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <SideTrigger side={side} siteName={siteName} />
            <DropdownMenuContent
              className="w-60"
              align="start"
              side={isMobile ? "bottom" : "right"}
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel>{siteName}</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={side} onValueChange={goTo}>
                  {sideOrder.map((s) => (
                    <SideOption key={s} side={s} />
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="gap-2 p-2" onSelect={allSites}>
                <span className="flex size-6 items-center justify-center rounded-md border">
                  <RiArrowLeftLine aria-hidden />
                </span>
                All sites
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  )
}
