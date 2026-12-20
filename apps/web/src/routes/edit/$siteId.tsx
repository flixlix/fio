import * as React from "react"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { z } from "zod"
import { Button } from "@workspace/ui/components/button"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"

import { CircuitEditor } from "@/components/editor/circuit-editor"
import { DataCard } from "@/components/editor/data-card"
import { DescribeBox } from "@/components/editor/describe-card"
import { EditorShell } from "@/components/editor/editor-shell"
import { NetworkEditor } from "@/components/editor/network-editor"
import { PanelEditor } from "@/components/editor/panel-editor"
import { RcdEditor } from "@/components/editor/rcd-editor"
import { Review, type IssueTarget } from "@/components/editor/review"
import { SiteEditor } from "@/components/editor/site-editor"
import { SiteLoader } from "@/components/editor/site-loader"

const tabs = [
  "describe",
  "rooms",
  "panel",
  "rcd",
  "circuits",
  "network",
  "data",
] as const
type Tab = (typeof tabs)[number]

const tabLabels: Record<Tab, string> = {
  describe: "Describe",
  rooms: "Rooms",
  panel: "Panel",
  rcd: "RCDs",
  circuits: "Circuits",
  network: "Network",
  data: "Data",
}

const searchSchema = z.object({
  tab: z.enum(tabs).optional().catch(undefined),
  panel: z.string().optional().catch(undefined),
  cabinet: z.string().optional().catch(undefined),
  module: z.string().optional().catch(undefined),
})

export const Route = createFileRoute("/edit/$siteId")({
  ssr: false,
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Edit · fio" }] }),
  component: EditRoute,
})

function EditRoute() {
  const { siteId } = Route.useParams()
  return (
    <SiteLoader siteId={siteId}>
      <Editor siteId={siteId} />
    </SiteLoader>
  )
}

function Editor({ siteId }: { siteId: string }) {
  const search = Route.useSearch()
  const tab: Tab = search.tab ?? "describe"
  const navigate = useNavigate({ from: Route.fullPath })
  const setSearch = React.useCallback(
    (patch: Partial<z.infer<typeof searchSchema>>, replace = true) =>
      void navigate({ search: (prev) => ({ ...prev, ...patch }), replace }),
    [navigate]
  )
  const fix = (target: IssueTarget) => {
    const tab: Tab = target.step
    setSearch(
      {
        tab,
        panel: "panelId" in target ? target.panelId : undefined,
        cabinet: "cabinetId" in target ? target.cabinetId : undefined,
        module: "moduleId" in target ? target.moduleId : undefined,
      },
      false
    )
    window.scrollTo({ top: 0 })
  }

  return (
    <EditorShell
      actions={
        <Button
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
          render={
            <Link
              to="/setup/$siteId"
              params={{ siteId }}
              search={{ step: "site" }}
            />
          }
        >
          Setup guide
        </Button>
      }
    >
      <Tabs
        value={tab}
        onValueChange={(v) => {
          const next = tabs.find((t) => t === v)
          if (next) setSearch({ tab: next, module: undefined }, false)
        }}
        className="gap-5"
      >
        <div className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4">
          <TabsList aria-label="Edit sections">
            {tabs.map((t) => (
              <TabsTrigger key={t} value={t} className="px-3">
                {tabLabels[t]}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="describe" className="flex flex-col gap-8">
          {tab === "describe" && (
            <>
              <DescribeBox
                id="describe-site"
                panelId={search.panel}
                cabinetId={search.cabinet}
                label="Tell fio what changed"
                placeholder="e.g. F7 is the kitchen sockets and the dishwasher, behind FI1. Port 15 is the garage camera, PoE."
                description="Write one change per sentence. You'll see the changes before anything is saved."
              />
              <Review onFix={fix} />
            </>
          )}
        </TabsContent>
        <TabsContent value="rooms">
          {tab === "rooms" && <SiteEditor />}
        </TabsContent>
        <TabsContent value="panel">
          {tab === "panel" && (
            <PanelEditor
              panelId={search.panel}
              onPanelChange={(panel) => setSearch({ panel })}
              onEditCircuit={(module) =>
                setSearch({ tab: "circuits", module }, false)
              }
            />
          )}
        </TabsContent>
        <TabsContent value="rcd">
          {tab === "rcd" && (
            <RcdEditor
              panelId={search.panel}
              onPanelChange={(panel) => setSearch({ panel })}
            />
          )}
        </TabsContent>
        <TabsContent value="circuits">
          {tab === "circuits" && (
            <CircuitEditor
              panelId={search.panel}
              moduleId={search.module}
              onPanelChange={(panel) => setSearch({ panel, module: undefined })}
              onModuleChange={(module) => setSearch({ module })}
            />
          )}
        </TabsContent>
        <TabsContent value="network">
          {tab === "network" && (
            <NetworkEditor
              cabinetId={search.cabinet}
              onCabinetChange={(cabinet) => setSearch({ cabinet })}
            />
          )}
        </TabsContent>
        <TabsContent value="data">{tab === "data" && <DataCard />}</TabsContent>
      </Tabs>
    </EditorShell>
  )
}
