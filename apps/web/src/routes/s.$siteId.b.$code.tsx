import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useEffect } from "react"

import { background } from "@/lib/background"

export const Route = createFileRoute("/s/$siteId/b/$code")({
  component: BreakerLink,
})

function BreakerLink() {
  const { siteId, code } = Route.useParams()
  const navigate = useNavigate()
  useEffect(() => {
    background(
      navigate({
        to: "/s/$siteId/panel",
        params: { siteId },
        search: { item: code.toUpperCase() },
        replace: true,
      })
    )
  }, [navigate, siteId, code])
  return null
}
