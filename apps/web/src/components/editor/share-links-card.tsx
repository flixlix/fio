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
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog"
import { Badge } from "@workspace/ui/components/badge"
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

import {
  formatShareDate,
  listShareLinks,
  revokeShareLink,
  shareLinkState,
} from "@/lib/share-links"
import type { ShareLink, ShareLinkState } from "@/lib/share-links"
import { CopyLinkButton } from "./copy-link-button"

type Loaded = { status: "failed" } | { status: "ready"; links: ShareLink[] }

const loadingSpinner = <Spinner aria-label="Loading share links" />

const stateLabels: Record<ShareLinkState, string> = {
  active: "Active",
  revoked: "Revoked",
  expired: "Expired",
}

async function fetchLinks(siteId: string): Promise<Loaded> {
  try {
    return { status: "ready", links: await listShareLinks(siteId) }
  } catch {
    return { status: "failed" }
  }
}

function RevokeButton({
  link,
  onRevoke,
}: {
  link: ShareLink
  onRevoke: () => void
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={(props) => <Button {...props} variant="outline" />}
        aria-label={`Revoke ${link.name}`}
      >
        Revoke
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke {link.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            The link stops working within a minute, and so do QR codes printed
            with it. Print new labels to replace them. This can&apos;t be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onRevoke}>
            Revoke
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function LinkRow({
  link,
  onRevoke,
}: {
  link: ShareLink
  onRevoke: (link: ShareLink) => void
}) {
  const state = shareLinkState(link)
  return (
    <li className="flex min-h-14 items-center gap-3 py-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{link.name}</span>
        <span className="text-sm text-muted-foreground">
          Created {formatShareDate(link.createdAt)}
          {link.visibility === "public"
            ? " · Hides the electrician's number"
            : ""}
        </span>
      </div>
      {state === "active" ? (
        <RevokeButton
          link={link}
          onRevoke={() => {
            onRevoke(link)
          }}
        />
      ) : (
        <Badge variant="secondary">{stateLabels[state]}</Badge>
      )}
    </li>
  )
}

function LinkList({
  request,
  onRetry,
  onRevoke,
}: {
  request: Promise<Loaded>
  onRetry: () => void
  onRevoke: (link: ShareLink) => void
}) {
  const loaded = React.use(request)
  if (loaded.status === "failed") {
    return (
      <div className="flex items-center gap-3">
        <p className="text-sm text-muted-foreground">
          Couldn&apos;t load the share links.
        </p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    )
  }
  if (loaded.links.length === 0) {
    return <p className="text-sm text-muted-foreground">No links yet.</p>
  }
  return (
    <ul aria-label="Share links" className="flex flex-col divide-y">
      {loaded.links.map((link) => (
        <LinkRow key={link.id} link={link} onRevoke={onRevoke} />
      ))}
    </ul>
  )
}

export function ShareLinksCard({ siteId }: { siteId: string }) {
  const [request, setRequest] = React.useState(async () => {
    const loaded = await fetchLinks(siteId)
    return loaded
  })
  const reload = () => {
    setRequest(fetchLinks(siteId))
  }
  const revoke = async (link: ShareLink) => {
    try {
      await revokeShareLink(siteId, link.id)
      toast.success(`Revoked ${link.name}`)
    } catch {
      toast.error("Couldn't revoke the link.")
    }
    reload()
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Share links</CardTitle>
        <CardDescription>
          Anyone with a link can look things up here, but not change them.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <CopyLinkButton siteId={siteId} onCreated={reload} />
        <React.Suspense fallback={loadingSpinner}>
          <LinkList
            request={request}
            onRetry={reload}
            onRevoke={(link) => {
              void revoke(link)
            }}
          />
        </React.Suspense>
      </CardContent>
    </Card>
  )
}
