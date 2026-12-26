import { useLocation } from "@tanstack/react-router"
import { SidebarProvider } from "@workspace/ui/components/sidebar"
import type { ReactNode } from "react"

import { useMediaQuery } from "@/lib/hooks"

const PANEL_PAGE = /^\/s\/[^/]+\/panel\/?$/u
const SHORT_LINK = /^\/s\/[^/]+\/[bp]\//u

export function RoomySidebar({ children }: { children: ReactNode }) {
  const detailsOpen = useLocation({
    select: ({ pathname, search }) =>
      SHORT_LINK.test(pathname) ||
      PANEL_PAGE.test(pathname) ||
      typeof search.item === "string",
  })
  const narrow = useMediaQuery("(min-width: 1024px) and (max-width: 1535px)")
  return (
    <SidebarProvider crowded={narrow && detailsOpen}>
      {children}
    </SidebarProvider>
  )
}
