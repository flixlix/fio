import type * as React from "react"
import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { useLoadSite } from "@/lib/editor"
import { EditorProvider } from "@/lib/editor-provider"

export function SiteLoader({
  siteId,
  children,
}: {
  siteId: string
  children: React.ReactNode
}) {
  const state = useLoadSite(siteId)
  if (state.status === "loading") {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }
  if (state.status === "missing") {
    return (
      <Empty className="min-h-svh">
        <EmptyHeader>
          <EmptyTitle>This home isn&apos;t on this device</EmptyTitle>
          <EmptyDescription>
            Homes are saved in this browser for now. Start a new one or import a
            backup.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button render={(props) => <Link {...props} to="/setup" />}>
            Go to setup
          </Button>
        </EmptyContent>
      </Empty>
    )
  }
  return (
    <EditorProvider key={state.site.id} site={state.site}>
      {children}
    </EditorProvider>
  )
}
