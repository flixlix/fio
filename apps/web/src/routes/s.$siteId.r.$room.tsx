import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useEffect } from "react"

import { slugify } from "@/data/text"
import { background } from "@/lib/background"

export const Route = createFileRoute("/s/$siteId/r/$room")({
  component: RoomLink,
})

function RoomLink() {
  const { siteId, room } = Route.useParams()
  const navigate = useNavigate()
  useEffect(() => {
    background(
      navigate({
        to: "/s/$siteId/rooms",
        params: { siteId },
        search: { room: slugify(room) },
        replace: true,
      })
    )
  }, [navigate, siteId, room])
  return null
}
