import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import type { Panel, Switch } from "@workspace/core"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Toaster } from "@workspace/ui/components/toast"

import { PanelBoard } from "@/components/editor/panel-board"
import { SettingsDialog } from "@/components/editor/settings-dialog"
import { LabelsCard, StartCard } from "@/components/setup/ready-cards"
import { TypeBadge } from "@/components/setup/setup-board"
import { SetupHeader } from "@/components/setup/setup-header"
import { useEditor } from "@/lib/editor"
import { FADE, RISE, riseDelay } from "@/lib/motion"
import { cn } from "@workspace/ui/lib/utils"

const linkClass = buttonVariants({ variant: "outline", className: "bg-card" })

const phoneDelay = 3
const lastDelay = 5

const editPanel = { edit: true } as const
const networkTab = { tab: "network" } as const

function summary(panels: Panel[]) {
  const switches = panels.reduce((n, p) => n + p.switches.length, 0)
  const rows = panels.reduce((n, p) => n + p.rowCount, 0)
  const panelText = panels.length === 1 ? "" : `${panels.length} panels · `
  return `${panelText}${rows} rows · ${switches} switches`
}

function NextLinks({ params }: { params: { siteId: string } }) {
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  return (
    <nav aria-label="More to set up" className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        className="bg-card"
        onClick={() => {
          setSettingsOpen(true)
        }}
      >
        Add rooms
      </Button>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <Link
        to="/s/$siteId/panel"
        params={params}
        search={editPanel}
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
        Open the home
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
        <div className="flex min-w-0 flex-[999_1_32rem] flex-col gap-5 max-sm:contents">
          <div className={cn(RISE, riseDelay(0), "flex flex-col gap-2")}>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              {title}
            </h1>
            <p className="text-muted-foreground">{summary(site.panels)}</p>
          </div>
          {site.panels.map((panel, i) => (
            <div
              key={panel.id}
              className={cn(RISE, riseDelay(i + 1), "max-sm:hidden")}
            >
              <PanelBoard
                panel={panel}
                onActivate={open}
                renderTileBadge={badge}
              />
            </div>
          ))}
          <div className={cn(FADE, riseDelay(lastDelay), "max-sm:order-last")}>
            <NextLinks params={params} />
          </div>
        </div>
        <aside className="flex w-full flex-col gap-4 lg:max-w-xs">
          <div className={cn(RISE, riseDelay(phoneDelay))}>
            <StartCard site={site} />
          </div>
          <div className={cn(RISE, riseDelay(phoneDelay + 1))}>
            <LabelsCard site={site} />
          </div>
        </aside>
      </main>
      <Toaster />
    </div>
  )
}
