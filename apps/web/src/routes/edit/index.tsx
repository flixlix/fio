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
    void getRepository()
      .list()
      .then((sites) => {
        const last = lastSiteId()
        const target = sites.find((s) => s.id === last) ?? sites[0]
        if (target)
          void navigate({
            to: "/edit/$siteId",
            params: { siteId: target.id },
            replace: true,
          })
        else void navigate({ to: "/setup", replace: true })
      })
  }, [navigate])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4">
      <Skeleton className="h-10 w-48" />
    </div>
  )
}
