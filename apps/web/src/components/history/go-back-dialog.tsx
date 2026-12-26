import * as React from "react"
import type { HistoryEntry } from "@workspace/client"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"

import { goBackTo, momentOf } from "@/lib/history"
import { siteActionError } from "@/lib/site-actions"

export function GoBackDialog({
  siteId,
  entry,
  onClose,
}: {
  siteId: string
  entry: HistoryEntry
  onClose: () => void
}) {
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState("")
  const confirm = async () => {
    setPending(true)
    setError("")
    try {
      await goBackTo(siteId, entry.version)
      onClose()
    } catch (error_) {
      setError(siteActionError(error_))
      setPending(false)
    }
  }
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Go back to {momentOf(entry.createdAt)}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Everything changed since then is undone, for everyone in this home.
            It stays in the history, so you can return to it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error !== "" && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={() => {
              void confirm()
            }}
          >
            {pending ? "Going back…" : "Go back"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
