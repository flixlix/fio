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
import { remoteRepository, repositoryMode } from "@/lib/repository"
import { homeLinkUrl } from "@/lib/home-link"
import { PrintChoices } from "./print-choices"
import { PrintPreview } from "./print-preview"
import type { PrintParts } from "./print-preview"
import { RowWidthFields } from "./row-width-field"

async function qrUrl(
  site: Site,
  { labels, table, qr }: PrintParts,
  onLinkCreated: () => void
): Promise<string | null> {
  if (!qr) return null
  try {
    await remoteRepository().flush()
    const url = await homeLinkUrl(site.id)
    onLinkCreated()
    return url
  } catch {
    toast.error(
      labels || table
        ? "Couldn't add the QR code. The rest is fine without it."
        : "Couldn't make the QR code. Try again."
    )
    return null
  }
}

async function makePrint(
  site: Site,
  parts: PrintParts,
  onLinkCreated: () => void
) {
  const { labels, table } = parts
  const url = await qrUrl(site, parts, onLinkCreated)
  if (!labels && !table && url === null) return
  try {
    await downloadLabels(site, { labels, table, url })
  } catch {
    toast.error("Couldn't make the PDF.")
  }
}

export function LabelsCard({
  site,
  onLinkCreated,
}: {
  site: Site
  onLinkCreated: () => void
}) {
  const canShare = repositoryMode() === "remote"
  const [parts, setParts] = React.useState<PrintParts>({
    labels: true,
    table: true,
    qr: canShare,
  })
  const [busy, setBusy] = React.useState(false)
  const hasSwitches = site.panels.some((panel) => panel.switches.length > 0)
  const hasPages = parts.qr || (hasSwitches && (parts.labels || parts.table))
  const download = async () => {
    setBusy(true)
    await makePrint(site, parts, onLinkCreated)
    setBusy(false)
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Print</CardTitle>
        <CardDescription>Choose what goes on paper.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid items-center gap-5 md:grid-cols-2">
          <PrintPreview {...parts} />
          <PrintChoices parts={parts} canShare={canShare} onChange={setParts} />
        </div>
        {parts.labels && <RowWidthFields panels={site.panels} />}
        <Button
          className="self-start"
          disabled={busy || !hasPages}
          onClick={() => {
            void download()
          }}
        >
          {busy ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <RiPrinterLine data-icon="inline-start" />
          )}
          Download PDF
        </Button>
      </CardContent>
    </Card>
  )
}
