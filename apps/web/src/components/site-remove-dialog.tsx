import * as React from "react"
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

import { siteActionError, siteRemovalCopy } from "@/lib/site-actions"
import type { SiteAccess } from "@/lib/site-actions"

export function SiteRemoveDialog({
  open,
  onOpenChange,
  access,
  name,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  access: SiteAccess
  name: string
  onConfirm: () => Promise<void>
}) {
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState("")
  const copy = siteRemovalCopy(access, name)
  const change = (next: boolean) => {
    if (pending) return
    setError("")
    onOpenChange(next)
  }
  const confirm = async () => {
    setPending(true)
    setError("")
    try {
      await onConfirm()
      onOpenChange(false)
    } catch (error_) {
      setError(siteActionError(error_))
    } finally {
      setPending(false)
    }
  }
  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{copy.title}</AlertDialogTitle>
          <AlertDialogDescription>{copy.description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error !== "" && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={() => {
              void confirm()
            }}
          >
            {pending ? copy.pending : copy.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
