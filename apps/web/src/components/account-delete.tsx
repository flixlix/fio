import * as React from "react"
import { Link } from "@tanstack/react-router"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { RiDeleteBinLine } from "@remixicon/react"

import { deleteAccount, fetchDeletionPlan } from "@/lib/account"
import type { DeleteOutcome, DeletionPlan } from "@/lib/account"

type Loaded = { status: "ready"; plan: DeletionPlan } | { status: "failed" }

async function loadPlan(): Promise<Loaded> {
  try {
    return { status: "ready", plan: await fetchDeletionPlan() }
  } catch {
    return { status: "failed" }
  }
}

const planSpinner = <Spinner aria-label="Checking your homes" />

function SiteList({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-medium">{title}</p>
      <ul className="flex flex-col gap-0.5 text-sm text-muted-foreground">
        {children}
      </ul>
    </div>
  )
}

function PlanSummary({ request }: { request: Promise<Loaded> }) {
  const loaded = React.use(request)
  if (loaded.status === "failed") {
    return (
      <p className="text-sm text-destructive">
        Couldn&apos;t check your homes. Try again in a moment.
      </p>
    )
  }
  const { deleteSites, handOver } = loaded.plan
  if (deleteSites.length === 0 && handOver.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        You don&apos;t own any homes, so nothing else is deleted.
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      {deleteSites.length > 0 && (
        <SiteList title="Deleted with your account">
          {deleteSites.map((site) => (
            <li key={site.siteId}>{site.siteName}</li>
          ))}
        </SiteList>
      )}
      {handOver.length > 0 && (
        <SiteList title="Handed over, so others keep them">
          {handOver.map((site) => (
            <li key={site.siteId}>
              {site.siteName} to {site.toName}
            </li>
          ))}
        </SiteList>
      )}
    </div>
  )
}

function FailedMessage() {
  return (
    <Alert variant="destructive">
      <AlertDescription>
        Couldn&apos;t delete your account. Nothing was removed. Try again.
      </AlertDescription>
    </Alert>
  )
}

function ConfirmButton({
  outcome,
  busy,
  onConfirm,
}: {
  outcome: DeleteOutcome | null
  busy: boolean
  onConfirm: () => void
}) {
  if (outcome === "sign-in-again") {
    return (
      <Link to="/sign-in" className={buttonVariants()}>
        Sign in again
      </Link>
    )
  }
  return (
    <Button variant="destructive" disabled={busy} onClick={onConfirm}>
      {busy && <Spinner data-icon="inline-start" />}
      Delete account
    </Button>
  )
}

export function DeleteAccountDialog({
  onDeleted,
}: {
  onDeleted: () => Promise<void>
}) {
  const [request, setRequest] = React.useState<Promise<Loaded> | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [outcome, setOutcome] = React.useState<DeleteOutcome | null>(null)
  const confirm = async () => {
    setBusy(true)
    const result = await deleteAccount()
    setBusy(false)
    setOutcome(result)
    if (result === "deleted") await onDeleted()
  }
  return (
    <AlertDialog
      onOpenChange={(open) => {
        setOutcome(null)
        if (open) setRequest(loadPlan())
      }}
    >
      <AlertDialogTrigger
        render={(props) => (
          <Button {...props} variant="destructive" className="h-11" />
        )}
      >
        <RiDeleteBinLine data-icon="inline-start" />
        Delete account
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            {outcome === "sign-in-again"
              ? "You signed in a while ago. Sign in again, then come back to Account to delete it."
              : "Your sign-in, sessions and memberships are removed for good. This can't be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {request && outcome !== "sign-in-again" && (
          <React.Suspense fallback={planSpinner}>
            <PlanSummary request={request} />
          </React.Suspense>
        )}
        {outcome === "failed" && <FailedMessage />}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <ConfirmButton
            outcome={outcome}
            busy={busy}
            onConfirm={() => {
              void confirm()
            }}
          />
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
