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
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { useState } from "react"

import { LabelRows } from "@/components/panel-page/label-rows"
import { LabelTools } from "@/components/panel-page/label-tools"
import { useLabelDraft } from "@/lib/label-draft"

function LeaveQuestion({
  open,
  onOpenChange,
  onLeave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onLeave: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
          <AlertDialogDescription>
            Your new labels will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onLeave}>
            Leave
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function LabelsDialog({
  open,
  onClose,
  onClosed,
}: {
  open: boolean
  onClose: () => void
  onClosed: () => void
}) {
  const draft = useLabelDraft()
  const [asks, setAsks] = useState(false)
  const leave = () => {
    if (draft.isChanged) setAsks(true)
    else onClose()
  }
  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) leave()
        }}
        onOpenChangeComplete={(next) => {
          if (!next) onClosed()
        }}
      >
        <DialogContent
          initialFocus="content"
          className="flex max-h-[calc(100svh-2rem)] flex-col gap-4 sm:max-w-xl"
        >
          <DialogHeader className="pr-8">
            <DialogTitle>Edit labels</DialogTitle>
            <DialogDescription>
              Translate sends the labels to Claude, made by Anthropic.
              {!draft.signedIn && " You need a fio account for it."}
            </DialogDescription>
          </DialogHeader>
          <LabelTools draft={draft} />
          <div className="-mx-6 min-h-0 overflow-y-auto border-y px-6 py-4">
            <LabelRows draft={draft} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={leave}>
              Cancel
            </Button>
            <Button
              disabled={!draft.isChanged || draft.translating}
              onClick={() => {
                if (draft.save()) onClose()
              }}
            >
              Save labels
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <LeaveQuestion open={asks} onOpenChange={setAsks} onLeave={onClose} />
    </>
  )
}

export function EditLabels() {
  const [state, setState] = useState<"closed" | "open" | "closing">("closed")
  return (
    <>
      <Button
        variant="outline"
        size="lg"
        onClick={() => {
          setState("open")
        }}
      >
        Edit labels
      </Button>
      {state !== "closed" && (
        <LabelsDialog
          open={state === "open"}
          onClose={() => {
            setState("closing")
          }}
          onClosed={() => {
            setState("closed")
          }}
        />
      )}
    </>
  )
}
