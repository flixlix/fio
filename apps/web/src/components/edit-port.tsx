import { Link } from "@tanstack/react-router"
import { useMemo } from "react"

import { useSite } from "@/lib/site-context"

export function EditPort({ cabinetId, n }: { cabinetId: string; n: number }) {
  const { params } = useSite()
  const search = useMemo(
    () => ({ tab: "network" as const, cabinet: cabinetId, port: n }),
    [cabinetId, n]
  )
  return (
    <Link
      to="/edit/$siteId"
      params={params}
      search={search}
      className="flex min-h-11 items-center self-start rounded-lg font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      Edit or move
    </Link>
  )
}
