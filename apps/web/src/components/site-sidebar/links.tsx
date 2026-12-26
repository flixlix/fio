import * as React from "react"
import { Link } from "@tanstack/react-router"
import { useSidebar } from "@workspace/ui/components/sidebar"
import {
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar-menu"
import type { RemixiconComponentType } from "@remixicon/react"

import { editSearchSchema, tabPages } from "@/components/editor/edit-page-tabs"
import type { Tab } from "@/components/editor/edit-page-tabs"
import { editIcons } from "@/components/site-sidebar/items"
import type { SiteTab } from "@/components/site-tabs"
import { patchSearch } from "@/lib/search-params"

type RenderFn = Extract<
  NonNullable<React.ComponentProps<typeof SidebarMenuButton>["render"]>,
  (...args: never[]) => unknown
>
export type LinkProps = Parameters<RenderFn>[0]

const currentTabActive = { exact: true, includeSearch: false } as const
const otherTabActive = { exact: true, includeSearch: true } as const

function useCloseOnPhone() {
  const { setOpenMobile } = useSidebar()
  return React.useCallback(() => {
    setOpenMobile(false)
  }, [setOpenMobile])
}

export function NavItem({
  label,
  icon: Icon,
  render,
}: {
  label: string
  icon: RemixiconComponentType
  render: RenderFn
}) {
  const close = useCloseOnPhone()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton tooltip={label} render={render} onClick={close}>
        <Icon aria-hidden />
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function ActionItem({
  label,
  icon: Icon,
  onAction,
}: {
  label: string
  icon: RemixiconComponentType
  onAction: () => void
}) {
  const close = useCloseOnPhone()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={label}
        onClick={() => {
          close()
          onAction()
        }}
      >
        <Icon aria-hidden />
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function ViewItem({
  params,
  tab,
}: {
  params: { siteId: string }
  tab: SiteTab
}) {
  const { to, activeOptions } = tab
  const render = React.useCallback(
    (props: LinkProps) => (
      <Link {...props} to={to} params={params} activeOptions={activeOptions} />
    ),
    [to, params, activeOptions]
  )
  return <NavItem label={tab.label} icon={tab.icon} render={render} />
}

export function EditItem({
  params,
  tab,
  current,
}: {
  params: { siteId: string }
  tab: Tab
  current: Tab | null
}) {
  const render = React.useCallback(
    (props: LinkProps) => (
      <Link
        {...props}
        to="/edit/$siteId"
        params={params}
        activeOptions={tab === current ? currentTabActive : otherTabActive}
        search={(prev) =>
          patchSearch(editSearchSchema, prev, { tab, switch: null })
        }
      />
    ),
    [params, tab, current]
  )
  return (
    <NavItem
      label={tabPages[tab].title}
      icon={editIcons[tab]}
      render={render}
    />
  )
}
