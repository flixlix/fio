import { RiAlertLine, RiArrowRightSLine } from "@remixicon/react"
import {
  capitalize,
  feedsInWords,
  indexPanelOf,
  nextTo,
  positionInWords,
  protectsRange,
} from "@workspace/core"
import type {
  PanelIndex,
  PanelModule,
  SearchResult,
  SiteIndex,
} from "@workspace/core"
import { useMemo } from "react"

import { CodeBadge } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { PanelView } from "@/components/panel-view"
import { RowStrip } from "@/components/row-strip"
import type { Need } from "@/lib/find-needs"
import { useSite } from "@/lib/site-context"

function headingFor(need: Need | null, m: PanelModule) {
  if (need === "off") return `Switch ${m.code}`
  if (need === "code") return m.code
  return `Switch off ${m.code}`
}

function whereText(index: SiteIndex, panel: PanelIndex, m: PanelModule) {
  const where = positionInWords(panel, m)
  return index.panels.length > 1
    ? `${panel.panel.name}, ${where}.`
    : `${capitalize(where)}.`
}

function alsoOff(m: PanelModule, result: SearchResult) {
  return m.points.filter(
    (p) => !result.hits.some((h) => h.room === p.room && h.name === p.name)
  )
}

function AlsoOff({ m, result }: { m: PanelModule; result: SearchResult }) {
  const others = useMemo(() => alsoOff(m, result), [m, result])
  if (result.hits.length === 0 || others.length === 0) return null
  return (
    <div className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
      <RiAlertLine className="mt-0.5 size-5 shrink-0 text-destructive" />
      <div className="flex flex-col gap-1">
        <p className="font-medium">
          {m.code} also cuts{" "}
          {others.length === 1
            ? "one more thing"
            : `${others.length} more things`}
        </p>
        <p className="text-sm text-muted-foreground">
          {others
            .map((p) => (p.room === "" ? p.name : `${p.name} (${p.room})`))
            .join(", ")}
        </p>
      </div>
    </div>
  )
}

function RcdHint({ panel, m }: { panel: PanelIndex; m: PanelModule }) {
  const { index } = useSite()
  const rcd = m.upstream
  if (!rcd) return null
  return (
    <div className="flex flex-col gap-2 rounded-2xl border p-4">
      <p className="font-medium">Is {m.code} still up?</p>
      <p className="text-muted-foreground">
        Then look at {rcd.code}, {nextTo(panel, m, rcd)}. If {rcd.code} is down,
        it cut {protectsRange(rcd, index)} together.
      </p>
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer items-center gap-1 font-medium text-primary marker:hidden">
          How to reset {rcd.code}
          <RiArrowRightSLine className="size-5 transition-transform group-open:rotate-90" />
        </summary>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-muted-foreground">
          <li>Switch off or unplug what you used last.</li>
          <li>Push {rcd.code} all the way up.</li>
          <li>
            If it drops again straight away, leave it down and call an
            electrician.
          </li>
        </ol>
      </details>
    </div>
  )
}

export function AnswerCard({
  module: m,
  result,
  need,
}: {
  module: PanelModule
  result: SearchResult
  need: Need | null
}) {
  const { index } = useSite()
  const panel = indexPanelOf(index, m)
  const feeds = feedsInWords(m)
  if (!panel) return null
  return (
    <section
      aria-label={`Answer: ${m.code}`}
      className="flex flex-col gap-4 rounded-3xl border bg-card p-4 sm:p-6"
    >
      {need === "off" && (
        <p className="text-sm font-medium text-muted-foreground">Most likely</p>
      )}
      <div className="flex items-center gap-4">
        <CodeBadge code={m.code} tone={m.type} size="lg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-2xl leading-tight font-semibold tracking-tight">
            <ItemLink
              itemKey={m.key}
              className="underline-offset-4 outline-none hover:underline focus-visible:underline"
            >
              {headingFor(need, m)}
            </ItemLink>
          </h2>
          {feeds !== "" && <p className="text-lg">{capitalize(feeds)}.</p>}
        </div>
      </div>
      <p className="text-lg font-medium">{whereText(index, panel, m)}</p>
      <div className="lg:hidden">
        <RowStrip panel={panel} row={m.row} activeKey={m.key} />
      </div>
      <PanelView
        panel={panel}
        selectedKey={m.key}
        mini
        className="hidden lg:block"
      />
      {need === "off" ? (
        <RcdHint panel={panel} m={m} />
      ) : (
        <AlsoOff m={m} result={result} />
      )}
    </section>
  )
}
