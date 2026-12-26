import * as React from "react"
import { Link } from "@tanstack/react-router"
import { RiBookOpenLine, RiHistoryLine } from "@remixicon/react"
import { Sidebar, SidebarRail } from "@workspace/ui/components/sidebar"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
} from "@workspace/ui/components/sidebar-menu"

import type { Tab } from "@/components/editor/edit-page-tabs"
import { EditItem, NavItem, ViewItem } from "@/components/site-sidebar/links"
import type { LinkProps } from "@/components/site-sidebar/links"
import { SiteHeading } from "@/components/site-sidebar/site-heading"
import { SITE_TABS } from "@/components/site-tabs"

const editTabs: Tab[] = [
  "missing",
  "panel",
  "breakers",
  "rcd",
  "network",
  "rooms",
  "data",
]

function SetupItem({ params }: { params: { siteId: string } }) {
  const render = React.useCallback(
    (props: LinkProps) => (
      <Link {...props} to="/setup/$siteId" params={params} />
    ),
    [params]
  )
  return <NavItem label="Setup guide" icon={RiBookOpenLine} render={render} />
}

function HistoryItem({ params }: { params: { siteId: string } }) {
  const render = React.useCallback(
    (props: LinkProps) => (
      <Link {...props} to="/s/$siteId/history" params={params} />
    ),
    [params]
  )
  return <NavItem label="History" icon={RiHistoryLine} render={render} />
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
    <Sidebar label="Home sections" collapsible="icon">
      <SiteHeading siteId={siteId} siteName={siteName} />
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
              {editTabs.map((tab) => (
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
            <HistoryItem params={params} />
            <SetupItem params={params} />
          </SidebarMenu>
        </SidebarFooter>
      )}
      <SidebarRail />
    </Sidebar>
  )
}
