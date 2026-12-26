import * as React from "react"
import { Link } from "@tanstack/react-router"
import { RiBookOpenLine, RiSettings3Line } from "@remixicon/react"
import { Sidebar, SidebarRail } from "@workspace/ui/components/sidebar"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
} from "@workspace/ui/components/sidebar-menu"

import {
  ActionItem,
  NavItem,
  PrintItem,
  ViewItem,
} from "@/components/site-sidebar/links"
import type { LinkProps } from "@/components/site-sidebar/links"
import { SettingsDialog } from "@/components/editor/settings-dialog"
import { SiteHeading } from "@/components/site-sidebar/site-heading"
import { SITE_TABS } from "@/components/site-tabs"

function SetupItem({ params }: { params: { siteId: string } }) {
  const render = React.useCallback(
    (props: LinkProps) => (
      <Link {...props} to="/setup/$siteId" params={params} />
    ),
    [params]
  )
  return <NavItem label="Setup guide" icon={RiBookOpenLine} render={render} />
}

export function SiteSidebar({
  siteId,
  siteName,
  editable,
}: {
  siteId: string
  siteName: string
  editable: boolean
}) {
  const params = React.useMemo(() => ({ siteId }), [siteId])
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  return (
    <>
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
              <SidebarMenu>
                <PrintItem params={params} />
              </SidebarMenu>
            </SidebarGroup>
          )}
        </SidebarContent>
        {editable && (
          <SidebarFooter>
            <SidebarMenu>
              <SetupItem params={params} />
              <ActionItem
                label="Settings"
                icon={RiSettings3Line}
                onAction={() => {
                  setSettingsOpen(true)
                }}
              />
            </SidebarMenu>
          </SidebarFooter>
        )}
        <SidebarRail />
      </Sidebar>
      {editable && (
        <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      )}
    </>
  )
}
