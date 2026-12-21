import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import type { Panel, Switch } from "@workspace/core"
import { buttonVariants } from "@workspace/ui/components/button"
import { Toaster } from "@workspace/ui/components/toast"

import { PanelBoard } from "@/components/editor/panel-board"
import { LabelsCard, PhoneCard } from "@/components/setup/ready-cards"
import { TypeBadge } from "@/components/setup/setup-board"
import { SetupHeader } from "@/components/setup/setup-header"
import { useEditor } from "@/lib/editor"

const linkClass = buttonVariants({ variant: "outline", className: "bg-card" })

const roomsTab = { tab: "rooms" } as const
const panelTab = { tab: "panel" } as const
const networkTab = { tab: "network" } as const
const breakersTab = { tab: "breakers" } as const

function summary(panels: Panel[]) {
  const switches = panels.reduce((n, p) => n + p.switches.length, 0)
  const rows = panels.reduce((n, p) => n + p.rowCount, 0)
  const panelText = panels.length === 1 ? "" : `${panels.length} panels · `
  return `${panelText}${rows} rows · ${switches} switches. Next, find out what each one does.`
}

function NextLinks({ params }: { params: { siteId: string } }) {
  return (
    <nav aria-label="More to set up" className="flex flex-wrap gap-2">
      <Link
        to="/edit/$siteId"
        params={params}
        search={roomsTab}
        className={linkClass}
      >
        Add rooms
      </Link>
      <Link
        to="/edit/$siteId"
        params={params}
        search={panelTab}
        className={linkClass}
      >
        Add another panel
      </Link>
      <Link
        to="/edit/$siteId"
        params={params}
        search={networkTab}
        className={linkClass}
      >
        Add a network cabinet
      </Link>
      <Link to="/s/$siteId" params={params} className={linkClass}>
        Open the site
      </Link>
    </nav>
  )
}

export function SetupReady() {
  const { site } = useEditor()
  const navigate = useNavigate()
  const params = React.useMemo(() => ({ siteId: site.id }), [site.id])
  const open = React.useCallback(
    (sw: Switch) => {
      void navigate({
        to: "/s/$siteId/b/$code",
        params: { siteId: site.id, code: sw.code },
      })
    },
    [navigate, site.id]
  )
  const badge = React.useCallback((sw: Switch) => <TypeBadge sw={sw} />, [])
  const title =
    site.panels.length === 1 && site.panels[0]
      ? `${site.panels[0].name} is ready`
      : `${site.name} is ready`
  return (
    <div className="flex min-h-svh flex-col bg-muted/30">
      <SetupHeader siteName={site.name} current={2} />
      <main className="mx-auto flex w-full max-w-7xl flex-wrap gap-8 px-4 py-8 sm:px-10 sm:py-12">
        <div className="flex min-w-0 flex-[999_1_32rem] flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              {title}
            </h1>
            <p className="text-muted-foreground">{summary(site.panels)}</p>
          </div>
          {site.panels.map((panel) => (
            <PanelBoard
              key={panel.id}
              panel={panel}
              onActivate={open}
              renderTileBadge={badge}
            />
          ))}
          <NextLinks params={params} />
        </div>
        <aside className="flex w-full flex-col gap-4 lg:max-w-xs">
          <PhoneCard site={site} />
          <LabelsCard site={site} />
          <p className="text-sm text-muted-foreground">
            No phone at hand? Switch one off and note what went dark in the{" "}
            <Link
              to="/edit/$siteId"
              params={params}
              search={breakersTab}
              className="underline underline-offset-4 hover:text-foreground"
            >
              editor
            </Link>
            .
          </p>
        </aside>
      </main>
      <Toaster />
    </div>
  )
}
