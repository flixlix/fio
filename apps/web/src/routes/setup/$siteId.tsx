import { createFileRoute } from "@tanstack/react-router"

import { SiteLoader } from "@/components/editor/site-loader"
import { SetupReady } from "@/components/setup/setup-ready"

export const Route = createFileRoute("/setup/$siteId")({
  ssr: false,
  head: () => ({ meta: [{ title: "Ready · fio" }] }),
  component: SetupRoute,
})

function SetupRoute() {
  const { siteId } = Route.useParams()
  return (
    <SiteLoader siteId={siteId}>
      <SetupReady />
    </SiteLoader>
  )
}
