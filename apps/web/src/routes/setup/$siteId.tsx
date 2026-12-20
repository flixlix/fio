import * as React from "react"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import { z } from "zod"
import { Button } from "@workspace/ui/components/button"
import { Progress } from "@workspace/ui/components/progress"
import { cn } from "@workspace/ui/lib/utils"
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiCheckLine,
} from "@remixicon/react"

import { CircuitEditor } from "@/components/editor/circuit-editor"
import { EditorShell, PageHeading } from "@/components/editor/editor-shell"
import { NetworkEditor } from "@/components/editor/network-editor"
import { PanelEditor } from "@/components/editor/panel-editor"
import { RcdEditor } from "@/components/editor/rcd-editor"
import { Review, type IssueTarget } from "@/components/editor/review"
import { SiteEditor } from "@/components/editor/site-editor"
import { SiteLoader } from "@/components/editor/site-loader"

const steps = ["site", "panel", "rcd", "circuits", "network", "review"] as const
type Step = (typeof steps)[number]

const stepInfo: Record<
  Step,
  { short: string; title: string; description: string }
> = {
  site: {
    short: "Home",
    title: "Name your home",
    description:
      "Give it a name and list the floors and rooms. Rooms are what people search for later.",
  },
  panel: {
    short: "Panel",
    title: "Copy the panel layout",
    description:
      "Go row by row, left to right. Type the codes printed on the panel, like Q1 FI1 F1-F6, and press Enter. You can fix types, widths and order afterwards.",
  },
  rcd: {
    short: "RCDs",
    title: "Which breakers sit behind which RCD?",
    description:
      "An RCD trips a whole group of breakers. Knowing the groups helps when power goes out in several rooms at once.",
  },
  circuits: {
    short: "Circuits",
    title: "What does each breaker feed?",
    description:
      "Add the lights, sockets and appliances on each breaker. Type a few words and let fio fill it in, or add them one by one.",
  },
  network: {
    short: "Network",
    title: "Where does each patch port lead?",
    description:
      "Tap a port and pick the room and device. Skip this if you have no network cabinet.",
  },
  review: {
    short: "Review",
    title: "Your map is ready",
    description:
      "Here's what's filled in and what's still missing. You can keep editing any time.",
  },
}

const searchSchema = z.object({
  step: z.enum(steps).optional().catch(undefined),
  panel: z.string().optional().catch(undefined),
  cabinet: z.string().optional().catch(undefined),
  module: z.string().optional().catch(undefined),
})

export const Route = createFileRoute("/setup/$siteId")({
  ssr: false,
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Set up · fio" }] }),
  component: SetupRoute,
})

function SetupRoute() {
  const { siteId } = Route.useParams()
  return (
    <SiteLoader siteId={siteId}>
      <SetupWizard siteId={siteId} />
    </SiteLoader>
  )
}

function SetupWizard({ siteId }: { siteId: string }) {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const step: Step = search.step ?? "site"
  const index = steps.indexOf(step)
  const info = stepInfo[step]

  const setSearch = React.useCallback(
    (patch: Partial<z.infer<typeof searchSchema>>) =>
      void navigate({
        search: (prev) => ({ ...prev, ...patch }),
        replace: true,
      }),
    [navigate]
  )

  const goTo = (
    next: Step,
    extra: Partial<z.infer<typeof searchSchema>> = {}
  ) => {
    void navigate({
      search: (prev) => ({ ...prev, module: undefined, ...extra, step: next }),
    })
    window.scrollTo({ top: 0 })
  }

  const fix = (target: IssueTarget) =>
    goTo(target.step, {
      panel: "panelId" in target ? target.panelId : undefined,
      cabinet: "cabinetId" in target ? target.cabinetId : undefined,
      module: "moduleId" in target ? target.moduleId : undefined,
    })

  const prev = steps[index - 1]
  const next = steps[index + 1]

  return (
    <EditorShell
      actions={
        <Button
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
          render={<Link to="/edit/$siteId" params={{ siteId }} />}
        >
          Open editor
        </Button>
      }
      nav={
        <nav aria-label="Setup steps" className="flex flex-col gap-2">
          <ol className="hidden gap-1 md:flex">
            {steps.map((s, i) => (
              <li key={s} className="flex-1">
                <button
                  type="button"
                  onClick={() => goTo(s)}
                  aria-current={s === step ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-2xl px-2 py-1.5 text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30",
                    s === step && "bg-muted font-medium text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] tabular-nums",
                      i < index &&
                        "border-primary bg-primary text-primary-foreground",
                      s === step && "border-primary text-primary"
                    )}
                  >
                    {i < index ? <RiCheckLine className="size-3" /> : i + 1}
                  </span>
                  {stepInfo[s].short}
                </button>
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-3 md:hidden">
            <span className="text-xs whitespace-nowrap text-muted-foreground">
              Step {index + 1} of {steps.length} · {info.short}
            </span>
            <Progress
              value={((index + 1) / steps.length) * 100}
              aria-label="Setup progress"
              className="flex-1"
            />
          </div>
        </nav>
      }
      footer={
        <>
          <Button
            variant="ghost"
            size="lg"
            disabled={!prev}
            onClick={() => prev && goTo(prev)}
          >
            <RiArrowLeftLine data-icon="inline-start" />
            Back
          </Button>
          <span className="flex-1" />
          {next ? (
            <Button size="lg" onClick={() => goTo(next)}>
              Next: {stepInfo[next].short}
              <RiArrowRightLine data-icon="inline-end" />
            </Button>
          ) : (
            <Button
              size="lg"
              render={<Link to="/edit/$siteId" params={{ siteId }} />}
            >
              Go to the editor
              <RiArrowRightLine data-icon="inline-end" />
            </Button>
          )}
        </>
      }
    >
      <PageHeading title={info.title} description={info.description} />
      {step === "site" && <SiteEditor />}
      {step === "panel" && (
        <PanelEditor
          panelId={search.panel}
          onPanelChange={(panel) => setSearch({ panel })}
          onEditCircuit={(module) =>
            goTo("circuits", { module, panel: search.panel })
          }
        />
      )}
      {step === "rcd" && (
        <RcdEditor
          panelId={search.panel}
          onPanelChange={(panel) => setSearch({ panel })}
        />
      )}
      {step === "circuits" && (
        <CircuitEditor
          panelId={search.panel}
          moduleId={search.module}
          onPanelChange={(panel) => setSearch({ panel, module: undefined })}
          onModuleChange={(module) => setSearch({ module })}
        />
      )}
      {step === "network" && (
        <NetworkEditor
          cabinetId={search.cabinet}
          onCabinetChange={(cabinet) => setSearch({ cabinet })}
        />
      )}
      {step === "review" && <Review onFix={fix} />}
    </EditorShell>
  )
}
