import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { slugify } from "@workspace/core"
import { useEffect } from "react"

export const Route = createFileRoute("/s/$siteId/r/$room")({
  component: RoomLink,
})

function RoomLink() {
  const { siteId, room } = Route.useParams()
  const navigate = useNavigate()
  useEffect(() => {
    void navigate({
      to: "/s/$siteId/rooms",
      params: { siteId },
      search: { room: slugify(room) },
      replace: true,
    })
  }, [navigate, siteId, room])
  return null
}
