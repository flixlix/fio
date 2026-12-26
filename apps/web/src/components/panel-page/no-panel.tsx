import { RiLayoutGridLine } from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"

import { useSite } from "@/lib/site-context"

export function NoPanel() {
  const { params, canEdit } = useSite()
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <RiLayoutGridLine />
        </EmptyMedia>
        <EmptyTitle>No panel yet</EmptyTitle>
        <EmptyDescription>
          {canEdit
            ? "Adding one takes about 2 minutes."
            : "The owner hasn't added the electrical panel to this home."}
        </EmptyDescription>
      </EmptyHeader>
      {canEdit && (
        <Link
          to="/setup/$siteId"
          params={params}
          className={buttonVariants({ size: "lg" })}
        >
          Set up a panel
        </Link>
      )}
    </Empty>
  )
}
