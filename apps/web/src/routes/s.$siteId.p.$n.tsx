import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/s/$siteId/p/$n")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/s/$siteId/ports",
      params: { siteId: params.siteId },
      search: { item: `P${params.n}`.toUpperCase() },
      replace: true,
    })
  },
})
