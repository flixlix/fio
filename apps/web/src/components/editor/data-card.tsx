import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import {
  ImportError,
  createSeedSite,
  exportSite,
  importSite,
} from "@workspace/core"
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
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { Separator } from "@workspace/ui/components/separator"
import { Textarea } from "@workspace/ui/components/textarea"
import { toast } from "@workspace/ui/components/toast"
import {
  RiClipboardLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiUpload2Line,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { downloadText } from "@/lib/hooks"
import { getRepository, repositoryMode } from "@/lib/repository"

import { exportFilename } from "./data-card-filename"
import { LabelsCard } from "./labels-card"
import { ShareLinksCard } from "./share-links-card"

const ERROR_DETAILS_SHOWN = 3

function importMessage(error: unknown) {
  return error instanceof ImportError
    ? [error.message, ...error.details.slice(0, ERROR_DETAILS_SHOWN)].join(" ")
    : "Couldn't read that file."
}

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

function FilePicker({ onText }: { onText: (raw: string) => void }) {
  const fileRef = React.useRef<HTMLInputElement>(null)
  const read = async (file: File) => {
    onText(await file.text())
  }
  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Choose a JSON file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (file) void read(file)
        }}
      />
      <Button
        variant="outline"
        className="self-start"
        onClick={() => {
          fileRef.current?.click()
        }}
      >
        <RiUpload2Line data-icon="inline-start" />
        Choose file
      </Button>
    </>
  )
}

function PasteField({
  text,
  error,
  onText,
}: {
  text: string
  error: string | null
  onText: (text: string) => void
}) {
  const invalid = error === null ? {} : { "data-invalid": true }
  const ariaInvalid = error === null ? {} : { "aria-invalid": true }
  return (
    <Field {...invalid}>
      <FieldLabel htmlFor="import-text">Or paste JSON</FieldLabel>
      <Textarea
        id="import-text"
        rows={4}
        value={text}
        {...ariaInvalid}
        placeholder='{"format":"fio.site","site":{…}}'
        onChange={(e) => {
          onText(e.target.value)
        }}
        className="font-mono text-xs"
      />
      {error !== null && <FieldError>{error}</FieldError>}
    </Field>
  )
}

function ImportCard() {
  const { site, replace } = useEditor()
  const [text, setText] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)

  const load = (raw: string) => {
    try {
      const imported = importSite(raw)
      replace({ ...imported, id: site.id }, `Imported ${imported.name}`)
      setError(null)
      setText("")
    } catch (error_) {
      setError(importMessage(error_))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Import</CardTitle>
        <CardDescription>
          Replaces this site with a fio export, or with a file from the first
          prototype. You can undo it.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FilePicker onText={load} />
        <PasteField text={text} error={error} onText={setText} />
        <Button
          variant="secondary"
          className="self-start"
          disabled={!text.trim()}
          onClick={() => {
            load(text)
          }}
        >
          Import pasted JSON
        </Button>
        <Separator />
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => {
            replace(
              { ...createSeedSite(), id: site.id },
              "Loaded the example home"
            )
          }}
        >
          Replace with example data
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
