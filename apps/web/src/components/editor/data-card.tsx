import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import {
  createSeedSite,
  exportSite,
  ImportError,
  importSite,
} from "@workspace/core"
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
import { downloadText, slugify } from "@/lib/hooks"
import { getRepository } from "@/lib/repository"

export function exportFilename(name: string) {
  return `${slugify(name)}.fio.json`
}

export function DataCard() {
  const { site, replace, discard } = useEditor()
  const navigate = useNavigate()
  const [text, setText] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const load = (raw: string) => {
    try {
      const imported = importSite(raw)
      replace({ ...imported, id: site.id }, `Imported ${imported.name}`)
      setError(null)
      setText("")
    } catch (e) {
      setError(
        e instanceof ImportError
          ? [e.message, ...e.details.slice(0, 3)].join(" ")
          : "Couldn't read that file."
      )
    }
  }

  return (
    <div className="flex flex-col gap-4">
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
            onClick={() =>
              downloadText(exportFilename(site.name), exportSite(site))
            }
          >
            <RiDownload2Line data-icon="inline-start" />
            Download JSON
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              navigator.clipboard
                .writeText(exportSite(site))
                .then(() => toast.success("Copied"))
                .catch(() => toast.error("Couldn't copy"))
            }
          >
            <RiClipboardLine data-icon="inline-start" />
            Copy JSON
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Import</CardTitle>
          <CardDescription>
            Replaces this site with a fio export, or with a file from the first
            prototype. You can undo it.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Choose a JSON file"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              if (file) void file.text().then(load)
            }}
          />
          <Button
            variant="outline"
            className="self-start"
            onClick={() => fileRef.current?.click()}
          >
            <RiUpload2Line data-icon="inline-start" />
            Choose file
          </Button>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="import-text">Or paste JSON</FieldLabel>
            <Textarea
              id="import-text"
              rows={4}
              value={text}
              aria-invalid={!!error || undefined}
              placeholder='{"format":"fio.site","site":{…}}'
              onChange={(e) => setText(e.target.value)}
              className="font-mono text-xs"
            />
            {error && <FieldError>{error}</FieldError>}
          </Field>
          <Button
            variant="secondary"
            className="self-start"
            disabled={!text.trim()}
            onClick={() => load(text)}
          >
            Import pasted JSON
          </Button>
          <Separator />
          <Button
            variant="ghost"
            className="self-start"
            onClick={() =>
              replace(
                { ...createSeedSite(), id: site.id },
                "Loaded the example home"
              )
            }
          >
            Replace with example data
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Delete this site</CardTitle>
          <CardDescription>
            Removes it from this device. Export it first if you want a copy.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="destructive" />}>
              <RiDeleteBinLine data-icon="inline-start" />
              Delete {site.name}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {site.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Its panels, breakers and ports are removed from this device.
                  This can't be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    discard()
                    void getRepository()
                      .remove(site.id)
                      .then(() => navigate({ to: "/setup" }))
                  }}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  )
}
