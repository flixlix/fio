import { useLocation } from "@tanstack/react-router"
import type { SiteItem } from "@workspace/core"

export function useOnDrawingPage(item: SiteItem): boolean {
  const pathname = useLocation({ select: (location) => location.pathname })
  return pathname.endsWith(item.type === "port" ? "/ports" : "/panel")
}
