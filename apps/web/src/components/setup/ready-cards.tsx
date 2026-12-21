import * as React from "react"
import { Link } from "@tanstack/react-router"
import type { Site } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { toast } from "@workspace/ui/components/toast"
import { RiPrinterLine } from "@remixicon/react"

import { QrImage } from "@/components/setup/qr-image"
import { downloadLabels } from "@/lib/labels"
import { repositoryMode } from "@/lib/repository"

function Card({
  title,
  children,
  accent = false,
}: {
  title: string
  children: React.ReactNode
  accent?: boolean
}) {
  return (
    <section
      aria-label={title}
      className={
        accent
          ? "flex flex-col gap-4 rounded-2xl border-2 border-primary bg-card p-5"
          : "flex flex-col gap-4 rounded-2xl border bg-card p-5"
      }
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export function PhoneCard({ site }: { site: Site }) {
  const synced = repositoryMode() === "remote"
  const url = `${globalThis.location.origin}/s/${site.id}`
  return (
    <Card title="Map it with your phone" accent>
      <p className="text-sm text-muted-foreground">
        Stand at the panel. Switch one off, then tap what went dark. fio
        suggests the next one.
      </p>
      {synced ? (
        <div className="flex items-center gap-4">
          <QrImage text={url} label={`QR code for ${site.name}`} />
          <p className="text-sm text-muted-foreground">
            Scan with your phone camera to open this site there.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            This site is only in this browser. Sign in to open it on your phone
            too.
          </p>
          <Button
            variant="outline"
            className="self-start"
            render={(props) => <Link {...props} to="/sign-in" />}
          >
            Sign in
          </Button>
        </div>
      )}
    </Card>
  )
}

export function LabelsCard({ site }: { site: Site }) {
  const [busy, setBusy] = React.useState(false)
  const count = site.panels.reduce((n, p) => n + p.switches.length, 0)
  const download = async () => {
    setBusy(true)
    try {
      await downloadLabels(site, null)
    } catch {
      toast.error("Couldn't make the labels.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card title="Print the code labels">
      <p className="text-sm text-muted-foreground">
        Stick the {count} codes on the panel today. Names fill in as you map,
        and you can print again any time.
      </p>
      <Button
        size="lg"
        className="h-11 self-start"
        disabled={busy || count === 0}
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
    </Card>
  )
}
