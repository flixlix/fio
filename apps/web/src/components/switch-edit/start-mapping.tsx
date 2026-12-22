import { firstUnmapped } from "@workspace/core"
import { buttonVariants } from "@workspace/ui/components/button"

import { ItemLink } from "@/components/item-link"
import { useSite } from "@/lib/site-context"

export function StartMapping() {
  const { index, canEdit } = useSite()
  const first = firstUnmapped(index.site)
  if (!first || !canEdit) return null
  return (
    <ItemLink itemKey={first.key} className={buttonVariants({ size: "lg" })}>
      Start with {first.code}
    </ItemLink>
  )
}
