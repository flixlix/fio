import * as React from "react"
import { ImportError, importSite } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { FieldError } from "@workspace/ui/components/field"
import { RiDownload2Line, RiUpload2Line } from "@remixicon/react"

import { track } from "@/lib/analytics"
import { useEditor } from "@/lib/editor"
import { downloadSite } from "@/lib/hooks"

const ERROR_DETAILS_SHOWN = 3

function restoreError(error: unknown): string {
  return error instanceof ImportError
    ? [error.message, ...error.details.slice(0, ERROR_DETAILS_SHOWN)].join(" ")
    : "Couldn't read that file."
}

export function BackupSettings({ onRestored }: { onRestored: () => void }) {
  const { site, replace } = useEditor()
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [error, setError] = React.useState("")

  const restore = async (file: File) => {
    try {
      const backup = importSite(await file.text())
      replace({ ...backup, id: site.id }, `Restored ${backup.name}`)
      track("Site imported", {})
      setError("")
      onRestored()
    } catch (error_) {
      setError(restoreError(error_))
    }
  }

  return (
    <section
      aria-labelledby="backup-heading"
      className="flex flex-col items-start gap-3"
    >
      <div className="flex flex-col gap-1">
        <h3 id="backup-heading" className="font-medium">
          Backup
        </h3>
        <p className="text-sm text-muted-foreground">
          A file with everything in this home. Restoring one replaces what is
          here now.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            downloadSite(site)
            track("Site exported", { as: "file" })
          }}
        >
          <RiDownload2Line data-icon="inline-start" />
          Download a backup
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            fileRef.current?.click()
          }}
        >
          <RiUpload2Line data-icon="inline-start" />
          Restore a backup
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Backup file"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (file) void restore(file)
          }}
        />
      </div>
      {error !== "" && <FieldError>{error}</FieldError>}
    </section>
  )
}
