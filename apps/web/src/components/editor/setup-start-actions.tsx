import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { RiFlashlightLine, RiUpload2Line } from "@remixicon/react"

export function StartActions({
  onImport,
  onExample,
}: {
  onImport: (file: File) => void
  onExample: () => void
}) {
  const fileRef = React.useRef<HTMLInputElement>(null)
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Button
        variant="outline"
        size="lg"
        onClick={() => {
          fileRef.current?.click()
        }}
      >
        <RiUpload2Line data-icon="inline-start" />
        Import a backup
      </Button>
      <Button variant="outline" size="lg" onClick={onExample}>
        <RiFlashlightLine data-icon="inline-start" />
        Try with example data
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Choose a fio JSON file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (file) onImport(file)
        }}
      />
    </div>
  )
}
