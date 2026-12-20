import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/s/$siteId/b/$code")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/s/$siteId/panel",
      params: { siteId: params.siteId },
      search: { item: params.code.toUpperCase() },
      replace: true,
    })
  },
})
