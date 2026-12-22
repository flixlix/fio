import { Link } from "@tanstack/react-router"
import { firstUnmapped } from "@workspace/core"
import type { Site } from "@workspace/core"
import { buttonVariants } from "@workspace/ui/components/button"
import { useMemo } from "react"

export function UnmappedCard({ site, count }: { site: Site; count: number }) {
  const code = firstUnmapped(site)?.code ?? ""
  const params = useMemo(() => ({ siteId: site.id, code }), [site.id, code])
  if (code === "") return null
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4">
      <h2 className="font-medium">
        {count === 1
          ? "1 breaker has nothing written down"
          : `${count} breakers have nothing written down`}
      </h2>
      <Link
        to="/s/$siteId/b/$code"
        params={params}
        className={buttonVariants()}
      >
        Start with {code}
      </Link>
    </section>
  )
}
