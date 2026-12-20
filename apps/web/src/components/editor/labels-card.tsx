import * as React from "react"
import type { Site } from "@workspace/core"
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
import { RiPrinterLine } from "@remixicon/react"

import { downloadLabels } from "@/lib/labels"

export function LabelsCard({ site }: { site: Site }) {
  const [busy, setBusy] = React.useState(false)
  const download = async () => {
    setBusy(true)
    try {
      await downloadLabels(site, null)
    } catch {
      toast.error("Couldn't make the labels")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Labels</CardTitle>
        <CardDescription>
          A PDF with a breaker table for the panel door and cut-out strips for
          each row of breakers.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          disabled={busy}
          onClick={() => {
            void download()
          }}
        >
          {busy ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <RiPrinterLine data-icon="inline-start" />
          )}
          Download labels
        </Button>
      </CardContent>
    </Card>
  )
}
