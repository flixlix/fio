import { createFileRoute, redirect } from "@tanstack/react-router"

import { slugify } from "@/data/site-index"

export const Route = createFileRoute("/s/$siteId/r/$room")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/s/$siteId/rooms",
      params: { siteId: params.siteId },
      search: { room: slugify(params.room) },
      replace: true,
    })
  },
})
