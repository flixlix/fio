import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { toast } from "@workspace/ui/components/toast"
import { RiLink } from "@remixicon/react"

import { remoteRepository } from "@/lib/repository"
import { createShareLink } from "@/lib/share-links"

export function CopyLinkButton({
  siteId,
  onCreated,
}: {
  siteId: string
  onCreated: () => void
}) {
  const [busy, setBusy] = React.useState(false)
  const copy = async () => {
    setBusy(true)
    try {
      await remoteRepository().flush()
      const { url } = await createShareLink(siteId, "Copied link")
      onCreated()
      await navigator.clipboard.writeText(url)
      toast.success("Link copied")
    } catch {
      toast.error("Couldn't copy a link.")
    }
    setBusy(false)
  }
  return (
    <Button
      variant="outline"
      className="self-start"
      disabled={busy}
      onClick={() => {
        void copy()
      }}
    >
      {busy ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <RiLink data-icon="inline-start" />
      )}
      Copy a new link
    </Button>
  )
}
