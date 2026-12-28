import * as React from "react"
import { Link } from "@tanstack/react-router"
import { firstUnmapped, toHomePath } from "@workspace/core"
import type { Site } from "@workspace/core"
import { Button, buttonVariants } from "@workspace/ui/components/button"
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

export function StartCard({ site }: { site: Site }) {
  const synced = repositoryMode() === "remote"
  const first = firstUnmapped(site)
  const code = first?.code ?? ""
  const params = React.useMemo(
    () => ({ siteId: site.id, code }),
    [site.id, code]
  )
  if (code === "") return null
  const url = `${globalThis.location.origin}${toHomePath(`/s/${site.id}`)}`
  return (
    <Card title="Find out what each one does" accent>
      <p className="text-muted-foreground">
        Switch one off, look what went dark, write it down.
      </p>
      <Link
        to="/s/$siteId/b/$code"
        params={params}
        className={buttonVariants({ size: "lg", className: "h-12 text-base" })}
      >
        Start with {code}
      </Link>
      {synced && (
        <div className="hidden items-center gap-4 sm:flex">
          <QrImage text={url} label={`QR code for ${site.name}`} />
          <p className="text-sm text-muted-foreground">
            Or scan this and do it on your phone at the panel.
          </p>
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
      await downloadLabels(site, { labels: true, table: false, url: null })
    } catch {
      toast.error("Couldn't make the labels.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card title="Print the code labels">
      <p className="text-sm text-muted-foreground">
        Stick the {count} codes on the panel today. Print again once you know
        what they do.
      </p>
      <Button
        size="lg"
        variant="outline"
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
