import * as React from "react"
import { ImportError, createSeedSite, importSite } from "@workspace/core"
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
import { RiUpload2Line } from "@remixicon/react"
import { track } from "@/lib/analytics"
import { useEditor } from "@/lib/editor"

const ERROR_DETAILS_SHOWN = 3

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

export function ImportCard() {
  const { site, replace } = useEditor()
  const [text, setText] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)

  const load = (raw: string) => {
    try {
      const imported = importSite(raw)
      replace({ ...imported, id: site.id }, `Imported ${imported.name}`)
      track("Site imported", {})
      setError(null)
      setText("")
    } catch (error_) {
      setError(
        error_ instanceof ImportError
          ? [
              error_.message,
              ...error_.details.slice(0, ERROR_DETAILS_SHOWN),
            ].join(" ")
          : "Couldn't read that file."
      )
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Import</CardTitle>
        <CardDescription>
          Replaces this site with a fio export. You can undo it.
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
