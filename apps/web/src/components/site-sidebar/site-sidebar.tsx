import * as React from "react"
import { Link } from "@tanstack/react-router"
import { RiBookOpenLine } from "@remixicon/react"
import { Sidebar, SidebarRail } from "@workspace/ui/components/sidebar"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
} from "@workspace/ui/components/sidebar-menu"

import { BrandGlyph } from "@/components/brand-mark"
import type { Tab } from "@/components/editor/edit-page-tabs"
import { editOrder } from "@/components/site-sidebar/items"
import { EditItem, NavItem, ViewItem } from "@/components/site-sidebar/links"
import type { LinkProps } from "@/components/site-sidebar/links"
import { SITE_TABS } from "@/components/site-tabs"

const setupSearch = { step: "site" } as const

function SidebarBrand({ siteName }: { siteName: string }) {
  return (
    <SidebarHeader>
      <div className="flex h-12 min-w-0 items-center gap-2 px-2 group-data-[collapsible=icon]:px-0">
        <Link
          to="/"
          aria-label="All sites"
          className="flex size-8 shrink-0 items-center justify-center rounded-xl ring-sidebar-ring outline-hidden hover:bg-sidebar-accent focus-visible:ring-3"
        >
          <BrandGlyph className="size-6" />
        </Link>
        <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
          <span className="font-heading text-sm leading-tight font-semibold">
            fio
          </span>
          <span className="truncate text-xs text-sidebar-foreground/70">
            {siteName}
          </span>
        </div>
      </div>
    </SidebarHeader>
  )
}

function SetupItem({ params }: { params: { siteId: string } }) {
  const render = React.useCallback(
    (props: LinkProps) => (
      <Link
        {...props}
        to="/setup/$siteId"
        params={params}
        search={setupSearch}
      />
    ),
    [params]
  )
  return <NavItem label="Setup guide" icon={RiBookOpenLine} render={render} />
}

export function SiteSidebar({
  siteId,
  siteName,
  editable,
  editTab,
}: {
  siteId: string
  siteName: string
  editable: boolean
  editTab: Tab | null
}) {
  const params = React.useMemo(() => ({ siteId }), [siteId])
  return (
    <Sidebar label="Site sections" collapsible="icon">
      <SidebarBrand siteName={siteName} />
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Look up</SidebarGroupLabel>
          <SidebarMenu>
            {SITE_TABS.map((tab) => (
              <ViewItem key={tab.to} params={params} tab={tab} />
            ))}
          </SidebarMenu>
        </SidebarGroup>
        {editable && (
          <SidebarGroup>
            <SidebarGroupLabel>Edit</SidebarGroupLabel>
            <SidebarMenu>
              {editOrder.map((tab) => (
                <EditItem
                  key={tab}
                  params={params}
                  tab={tab}
                  current={editTab}
                />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>
      {editable && (
        <SidebarFooter>
          <SidebarMenu>
            <SetupItem params={params} />
          </SidebarMenu>
        </SidebarFooter>
      )}
      <SidebarRail />
    </Sidebar>
  )
}
