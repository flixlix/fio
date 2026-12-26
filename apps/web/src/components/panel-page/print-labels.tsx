import { RiPrinterLine } from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"

import { printSearch } from "@/components/editor/print-page"
import { useSite } from "@/lib/site-context"

export function PrintLabels() {
  const { params, canEdit } = useSite()
  if (!canEdit) return null
  return (
    <Link
      to="/edit/$siteId"
      params={params}
      search={printSearch}
      className={buttonVariants({ variant: "outline", size: "lg" })}
    >
      <RiPrinterLine data-icon="inline-start" />
      Print labels
    </Link>
  )
}
