import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { getRepository, lastSiteId } from "@/lib/repository"

export const Route = createFileRoute("/edit/")({
  ssr: false,
  component: EditIndex,
})

function EditIndex() {
  const navigate = useNavigate()
  React.useEffect(() => {
    const redirect = async () => {
      const sites = await getRepository().list()
      const last = lastSiteId()
      const target = sites.find((s) => s.id === last) ?? sites[0]
      await (target
        ? navigate({
            to: "/edit/$siteId",
            params: { siteId: target.id },
            replace: true,
          })
        : navigate({ to: "/setup", replace: true }))
    }
    void redirect()
  }, [navigate])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4">
      <Skeleton className="h-10 w-48" />
    </div>
  )
}
