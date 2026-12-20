import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useEffect } from "react"

export const Route = createFileRoute("/s/$siteId/p/$n")({
  component: PortLink,
})

function PortLink() {
  const { siteId, n } = Route.useParams()
  const navigate = useNavigate()
  useEffect(() => {
    void navigate({
      to: "/s/$siteId/ports",
      params: { siteId },
      search: { item: `P${n}`.toUpperCase() },
      replace: true,
    })
  }, [navigate, siteId, n])
  return null
}
