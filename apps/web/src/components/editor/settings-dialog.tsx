import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

import { SiteSettings } from "./site-settings"

export function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        initialFocus="content"
        className="flex max-h-[calc(100svh-2rem)] flex-col gap-0 pb-0 sm:max-w-3xl"
      >
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>
        <div className="-mx-6 min-h-0 overflow-y-auto px-6 pt-6 pb-6">
          <SiteSettings />
        </div>
      </DialogContent>
    </Dialog>
  )
}
