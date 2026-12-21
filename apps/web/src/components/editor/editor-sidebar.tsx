import * as React from "react"
import { Link } from "@tanstack/react-router"
import { RiBookOpenLine, RiEyeLine } from "@remixicon/react"
import {
  Sidebar,
  SidebarRail,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar-menu"

import { BrandGlyph } from "@/components/brand-mark"
import { editSearchSchema, tabLabels } from "@/components/editor/edit-page-tabs"
import type { Tab } from "@/components/editor/edit-page-tabs"
import {
  footerTabs,
  navGroups,
  tabIcons,
} from "@/components/editor/edit-nav-items"
import { useEditor } from "@/lib/editor"
import { patchSearch } from "@/lib/search-params"

type NavProps = { siteId: string; current: Tab }

type RenderFn = Extract<
  NonNullable<React.ComponentProps<typeof SidebarMenuButton>["render"]>,
  (...args: never[]) => unknown
>
type LinkProps = Parameters<RenderFn>[0]

const setupSearch = { step: "site" } as const
const currentTabActive = { exact: true, includeSearch: false } as const
const otherTabActive = { exact: true, includeSearch: true } as const

function useParams(siteId: string) {
  return React.useMemo(() => ({ siteId }), [siteId])
}

function useCloseOnPhone() {
  const { setOpenMobile } = useSidebar()
  return React.useCallback(() => {
    setOpenMobile(false)
  }, [setOpenMobile])
}

function TabItem({ siteId, current, tab }: NavProps & { tab: Tab }) {
  const Icon = tabIcons[tab]
  const label = tabLabels[tab]
  const params = useParams(siteId)
  const close = useCloseOnPhone()
  const render = React.useCallback(
    (props: LinkProps) => (
      <Link
        {...props}
        to="/edit/$siteId"
        params={params}
        activeOptions={tab === current ? currentTabActive : otherTabActive}
        search={(prev) =>
          patchSearch(editSearchSchema, prev, { tab, module: null })
        }
      />
    ),
    [params, tab, current]
  )
  return (
    <SidebarMenuItem>
      <SidebarMenuButton tooltip={label} render={render} onClick={close}>
        <Icon aria-hidden />
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function SiteLinks({ siteId }: { siteId: string }) {
  const params = useParams(siteId)
  const setup = React.useCallback(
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
  const view = React.useCallback(
    (props: LinkProps) => <Link {...props} to="/s/$siteId" params={params} />,
    [params]
  )
  return (
    <>
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="Setup guide" render={setup}>
          <RiBookOpenLine aria-hidden />
          <span>Setup guide</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="View site" render={view}>
          <RiEyeLine aria-hidden />
          <span>View site</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </>
  )
}

function SidebarBrand() {
  const { site } = useEditor()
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
            {site.name}
          </span>
        </div>
      </div>
    </SidebarHeader>
  )
}

export function EditorSidebar({ siteId, current }: NavProps) {
  return (
    <Sidebar label="Edit sections" collapsible="icon">
      <SidebarBrand />
      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {group.tabs.map((tab) => (
                <TabItem
                  key={tab}
                  siteId={siteId}
                  current={current}
                  tab={tab}
                />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {footerTabs.map((tab) => (
            <TabItem key={tab} siteId={siteId} current={current} tab={tab} />
          ))}
          <SiteLinks siteId={siteId} />
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
