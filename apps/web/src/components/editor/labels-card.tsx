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
import type { PrintParts } from "./print-choices"
import { RowWidthFields } from "./row-width-field"

async function qrUrl(
  site: Site,
  wanted: boolean,
  onLinkCreated: () => void
): Promise<string | null> {
  if (!wanted) return null
  try {
    await remoteRepository().flush()
    const url = await homeLinkUrl(site.id)
    onLinkCreated()
    return url
  } catch {
    toast.error("Couldn't add the QR code. The rest is fine without it.")
    return null
  }
}

async function makePrint(
  site: Site,
  { labels, table, qr }: PrintParts,
  onLinkCreated: () => void
) {
  try {
    const url = await qrUrl(site, table && qr, onLinkCreated)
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
  const hasPages = hasSwitches && (parts.labels || parts.table)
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
        <PrintChoices parts={parts} canShare={canShare} onChange={setParts} />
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
