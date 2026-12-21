import * as React from "react"
import { Link, useLocation } from "@tanstack/react-router"
import { RiBookOpenLine } from "@remixicon/react"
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
import { SideSwitcher } from "@/components/site-sidebar/side-switcher"
import { sideOf, sides } from "@/components/site-sidebar/sides"

const setupSearch = { step: "site" } as const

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
  const pathname = useLocation({ select: (l) => l.pathname })
  const side = sideOf(pathname, editTab)
  const { views, edits } = sides[side]
  return (
    <Sidebar label="Site sections" collapsible="icon">
      <SideSwitcher
        siteId={siteId}
        siteName={siteName}
        side={side}
        editing={editTab !== null}
      />
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Look up</SidebarGroupLabel>
          <SidebarMenu>
            {views.map((tab) => (
              <ViewItem key={tab.to} params={params} tab={tab} />
            ))}
          </SidebarMenu>
        </SidebarGroup>
        {editable && (
          <SidebarGroup>
            <SidebarGroupLabel>Edit</SidebarGroupLabel>
            <SidebarMenu>
              {edits.map((tab) => (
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
