import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { exportSite } from "@workspace/core"
import type { Site } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { toast } from "@workspace/ui/components/toast"
import {
  RiClipboardLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiLogoutBoxRLine,
} from "@remixicon/react"
import { SiteRemoveDialog } from "@/components/site-remove-dialog"
import { useEditor } from "@/lib/editor"
import { downloadSite } from "@/lib/hooks"
import { track } from "@/lib/analytics"
import { repositoryMode } from "@/lib/repository"
import { removeSite, useSiteAccess } from "@/lib/site-actions"
import { LabelsCard } from "./labels-card"
import { ShareLinksCard } from "./share-links-card"
import { SignInToShareCard } from "./sign-in-to-share-card"
import { ImportCard } from "./data-card-import"

async function copySite(site: Site) {
  try {
    await navigator.clipboard.writeText(exportSite(site))
    track("Site exported", { as: "copy" })
    toast.success("Copied")
  } catch {
    toast.error("Couldn't copy")
  }
}

function ExportCard({ site }: { site: Site }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Export</CardTitle>
        <CardDescription>
          A JSON file with everything: floors, rooms, panels, breakers and
          ports. Keep it as a backup or move it to another device.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            downloadSite(site)
            track("Site exported", { as: "file" })
          }}
        >
          <RiDownload2Line data-icon="inline-start" />
          Download JSON
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            void copySite(site)
          }}
        >
          <RiClipboardLine data-icon="inline-start" />
          Copy JSON
        </Button>
      </CardContent>
    </Card>
  )
}

function DeleteCard({ site }: { site: Site }) {
  const { discard } = useEditor()
  const navigate = useNavigate()
  const access = useSiteAccess(site.id)
  const [open, setOpen] = React.useState(false)
  const leaving = access === "leave"
  const remove = async () => {
    await removeSite(site.id, access)
    discard()
    await navigate({ to: "/" })
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {leaving ? "Leave this home" : "Delete this home"}
        </CardTitle>
        <CardDescription>
          {leaving
            ? "Only an owner can delete it. You can leave it instead."
            : "Export it first if you want a copy."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          variant="destructive"
          onClick={() => {
            setOpen(true)
          }}
        >
          {leaving ? (
            <RiLogoutBoxRLine data-icon="inline-start" />
          ) : (
            <RiDeleteBinLine data-icon="inline-start" />
          )}
          {leaving ? "Leave" : "Delete"} {site.name}
        </Button>
        <SiteRemoveDialog
          open={open}
          onOpenChange={setOpen}
          access={access}
          name={site.name}
          onConfirm={remove}
        />
      </CardContent>
    </Card>
  )
}

export function DataCard() {
  const { site } = useEditor()
  const [linksVersion, setLinksVersion] = React.useState(0)
  const onLinkCreated = React.useCallback(() => {
    setLinksVersion((count) => count + 1)
  }, [])
  return (
    <div className="flex flex-col gap-4">
      <LabelsCard site={site} onLinkCreated={onLinkCreated} />
      {repositoryMode() === "remote" ? (
        <ShareLinksCard key={linksVersion} siteId={site.id} />
      ) : (
        <SignInToShareCard />
      )}
      <ExportCard site={site} />
      <ImportCard />
      <DeleteCard site={site} />
    </div>
  )
}
