import { Link } from "@tanstack/react-router"
import { useSidebar } from "@workspace/ui/components/sidebar"
import {
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar-menu"
import { useCallback } from "react"

import type { LinkProps } from "@/components/site-sidebar/links"
import { SiteAvatar } from "@/components/site-avatar"

export function SiteHeading({
  siteId,
  siteName,
}: {
  siteId: string
  siteName: string
}) {
  const { setOpenMobile } = useSidebar()
  const close = useCallback(() => {
    setOpenMobile(false)
  }, [setOpenMobile])
  const render = useCallback(
    (props: LinkProps) => <Link {...props} to="/" />,
    []
  )
  return (
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip="All sites"
            render={render}
            onClick={close}
            className="h-12 group-data-[collapsible=icon]:p-0!"
          >
            <SiteAvatar siteId={siteId} className="size-8!" />
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="truncate font-medium">{siteName}</span>
              <span className="truncate text-xs text-sidebar-foreground/70">
                All sites
              </span>
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  )
}
