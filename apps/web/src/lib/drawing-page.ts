import { useLocation } from "@tanstack/react-router"

export function useOnDrawingPage(): boolean {
  const pathname = useLocation({ select: (location) => location.pathname })
  return pathname.endsWith("/panel")
}
