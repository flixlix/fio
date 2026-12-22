import { SidebarProvider } from "@workspace/ui/components/sidebar"
import type { ReactNode } from "react"

import { useMediaQuery } from "@/lib/hooks"
import { useSelection } from "@/lib/selection"

export function RoomySidebar({ children }: { children: ReactNode }) {
  const { item } = useSelection()
  const narrow = useMediaQuery("(min-width: 1024px) and (max-width: 1535px)")
  return (
    <SidebarProvider crowded={narrow && item !== null}>
      {children}
    </SidebarProvider>
  )
}
