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
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Spinner } from "@workspace/ui/components/spinner"
import { Switch } from "@workspace/ui/components/switch"
import { toast } from "@workspace/ui/components/toast"
import { RiPrinterLine } from "@remixicon/react"

import { downloadLabels } from "@/lib/labels"
import { remoteRepository, repositoryMode } from "@/lib/repository"
import { homeLinkUrl } from "@/lib/home-link"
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
    toast.error("Couldn't add the QR code. The labels are fine without it.")
    return null
  }
}

async function makeLabels(
  site: Site,
  withQr: boolean,
  onLinkCreated: () => void
) {
  try {
    await downloadLabels(site, await qrUrl(site, withQr, onLinkCreated))
  } catch {
    toast.error("Couldn't make the labels.")
  }
}

function QrSwitch({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <Field orientation="horizontal">
      <div className="flex flex-col gap-1">
        <FieldLabel htmlFor="labels-qr">Add a QR code</FieldLabel>
        <FieldDescription>
          Anyone who scans it can look things up, but not change them.
        </FieldDescription>
      </div>
      <Switch id="labels-qr" checked={checked} onCheckedChange={onChange} />
    </Field>
  )
}

export function LabelsCard({
  site,
  onLinkCreated,
}: {
  site: Site
  onLinkCreated: () => void
}) {
  const signedIn = repositoryMode() === "remote"
  const [withQr, setWithQr] = React.useState(true)
  const [busy, setBusy] = React.useState(false)
  const download = async () => {
    setBusy(true)
    await makeLabels(site, signedIn && withQr, onLinkCreated)
    setBusy(false)
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Labels</CardTitle>
        <CardDescription>
          Strips to stick under your switches, and a list for the panel door.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <RowWidthFields panels={site.panels} />
        {signedIn && <QrSwitch checked={withQr} onChange={setWithQr} />}
          <Button
            className="self-start"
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
