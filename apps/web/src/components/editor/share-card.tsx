import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Spinner } from "@workspace/ui/components/spinner"
import { toast } from "@workspace/ui/components/toast"
import { RiLink } from "@remixicon/react"

import { homeLinkUrl } from "@/lib/home-link"
import { remoteRepository } from "@/lib/repository"
import {
  listShareLinks,
  revokeShareLink,
  shareLinkState,
} from "@/lib/share-links"
import type { ShareLink } from "@/lib/share-links"
import { StopSharingButton } from "./stop-sharing-button"

type Loaded = { status: "failed" } | { status: "ready"; links: ShareLink[] }

async function fetchActiveLinks(siteId: string): Promise<Loaded> {
  try {
    const links = await listShareLinks(siteId)
    return {
      status: "ready",
      links: links.filter((link) => shareLinkState(link) === "active"),
    }
  } catch {
    return { status: "failed" }
  }
}

function CopyLinkButton({
  siteId,
  onCopied,
}: {
  siteId: string
  onCopied: () => void
}) {
  const [busy, setBusy] = React.useState(false)
  const copy = async () => {
    setBusy(true)
    try {
      await remoteRepository().flush()
      const url = await homeLinkUrl(siteId)
      onCopied()
      await navigator.clipboard.writeText(url)
      toast.success("Link copied")
    } catch {
      toast.error("Couldn't copy the link.")
    }
    setBusy(false)
  }
  return (
    <Button
      variant="outline"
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
      Copy link
    </Button>
  )
}

function StopSharing({
  request,
  onRetry,
  onStop,
}: {
  request: Promise<Loaded>
  onRetry: () => void
  onStop: (links: ShareLink[]) => void
}) {
  const loaded = React.use(request)
  if (loaded.status === "failed") {
    return (
      <Button variant="ghost" onClick={onRetry}>
        Couldn&apos;t check sharing. Try again
      </Button>
    )
  }
  if (loaded.links.length === 0) return null
  return (
    <StopSharingButton
      onStop={() => {
        onStop(loaded.links)
      }}
    />
  )
}

export function ShareCard({ siteId }: { siteId: string }) {
  const [request, setRequest] = React.useState(async () => {
    const loaded = await fetchActiveLinks(siteId)
    return loaded
  })
  const reload = () => {
    React.startTransition(() => {
      setRequest(fetchActiveLinks(siteId))
    })
  }
  const stop = async (links: ShareLink[]) => {
    try {
      await Promise.all(
        links.map(async (link) => {
          await revokeShareLink(siteId, link.id)
        })
      )
      toast.success("Sharing stopped")
    } catch {
      toast.error("Couldn't stop sharing. Try again.")
    }
    reload()
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Share</CardTitle>
        <CardDescription>
          Anyone with the link can look things up, but not change them.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <CopyLinkButton siteId={siteId} onCopied={reload} />
        <React.Suspense fallback={null}>
          <StopSharing
            request={request}
            onRetry={reload}
            onStop={(links) => {
              void stop(links)
            }}
          />
        </React.Suspense>
      </CardContent>
    </Card>
  )
}
