import { useRouter } from "@tanstack/react-router"
import { useEffect } from "react"

import { trackView } from "@/lib/analytics"

export function PageViews() {
  const router = useRouter()
  useEffect(() => {
    const report = () => {
      const match = router.state.matches.at(-1)
      if (match) trackView(match.fullPath, router.state.location.search)
    }
    report()
    return router.subscribe("onResolved", report)
  }, [router])
  return null
}
