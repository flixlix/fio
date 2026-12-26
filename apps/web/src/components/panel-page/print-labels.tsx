import { RiPrinterLine } from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"

import { useSite } from "@/lib/site-context"

const dataTab = { tab: "data" } as const

export function PrintLabels() {
  const { params, canEdit } = useSite()
  if (!canEdit) return null
  return (
    <Link
      to="/edit/$siteId"
      params={params}
      search={dataTab}
      className={buttonVariants({ variant: "outline", size: "lg" })}
    >
      <RiPrinterLine data-icon="inline-start" />
      Print labels
    </Link>
  )
}
