import { Link, createFileRoute } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"

import { HistoryList } from "@/components/history/history-list"
import { repositoryMode } from "@/lib/repository"
import { useSite } from "@/lib/site-context"

export const Route = createFileRoute("/s/$siteId/history")({
  component: HistoryPage,
})

function SignInForHistory() {
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-muted-foreground">
        This home is only in this browser. Sign in, and fio keeps every change
        from then on.
      </p>
      <Link to="/sign-in" className={buttonVariants({ size: "lg" })}>
        Sign in
      </Link>
    </div>
  )
}

function OwnerOnly() {
  const { params } = useSite()
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-muted-foreground">
        Only people who can edit this home see what changed.
      </p>
      <Link
        to="/s/$siteId"
        params={params}
        className={buttonVariants({ variant: "outline", size: "lg" })}
      >
        Find a switch
      </Link>
    </div>
  )
}

function HistoryBody() {
  const { siteId, canEdit } = useSite()
  if (!canEdit) return <OwnerOnly />
  if (repositoryMode() !== "remote") return <SignInForHistory />
  return <HistoryList siteId={siteId} />
}

function HistoryPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-4 lg:px-8 lg:pt-10">
      <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
        History
      </h1>
      <HistoryBody />
    </div>
  )
}
