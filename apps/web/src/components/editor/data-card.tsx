import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { exportSite } from "@workspace/core"
import type { Site } from "@workspace/core"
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
} from "@remixicon/react"
import { useEditor } from "@/lib/editor"
import { downloadText } from "@/lib/hooks"
import { getRepository, repositoryMode } from "@/lib/repository"
import { exportFilename } from "./data-card-filename"
import { LabelsCard } from "./labels-card"
import { ShareLinksCard } from "./share-links-card"
import { ImportCard } from "./data-card-import"

async function copySite(site: Site) {
  try {
    await navigator.clipboard.writeText(exportSite(site))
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
            downloadText(exportFilename(site.name), exportSite(site))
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
  const remove = async () => {
    discard()
    await getRepository().remove(site.id)
    await navigate({ to: "/setup" })
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Delete this site</CardTitle>
        <CardDescription>
          Removes it from this device. Export it first if you want a copy.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog>
          <AlertDialogTrigger
            render={(props) => <Button {...props} variant="destructive" />}
          >
            <RiDeleteBinLine data-icon="inline-start" />
            Delete {site.name}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {site.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Its panels, breakers and ports are removed from this device.
                This can&apos;t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  void remove()
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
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
      <ExportCard site={site} />
      <ImportCard />
      <DeleteCard site={site} />
      {repositoryMode() === "remote" && (
        <ShareLinksCard key={linksVersion} siteId={site.id} />
      )}
    </div>
  )
}
