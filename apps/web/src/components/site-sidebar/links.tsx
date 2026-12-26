import * as React from "react"
import { Link } from "@tanstack/react-router"
import { useSidebar } from "@workspace/ui/components/sidebar"
import {
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar-menu"
import { RiPrinterLine } from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import { printPage, printSearch } from "@/components/editor/print-page"
import type { SiteTab } from "@/components/site-tabs"

type RenderFn = Extract<
  NonNullable<React.ComponentProps<typeof SidebarMenuButton>["render"]>,
  (...args: never[]) => unknown
>
export type LinkProps = Parameters<RenderFn>[0]

const anySearch = { exact: true, includeSearch: false } as const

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

export function PrintItem({ params }: { params: { siteId: string } }) {
  const render = React.useCallback(
    (props: LinkProps) => (
      <Link
        {...props}
        to="/edit/$siteId"
        params={params}
        search={printSearch}
        activeOptions={anySearch}
      />
    ),
    [params]
  )
  return (
    <NavItem label={printPage.title} icon={RiPrinterLine} render={render} />
  )
}
