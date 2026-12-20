import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"
import type { ReactNode } from "react"

import { CodeBadge } from "@/components/code-badge"
import type { CodeTone } from "@/components/code-tone"
import { KindIcon } from "@/components/kind-icon"
import type { IndexEntryKind, PanelModule } from "@/data/site-index"
import { itemCode, locationOf, protectsRange } from "@/data/site-search"
import type { SearchResult, SiteItem } from "@/data/site-search"
import { ItemLink } from "@/components/item-link"
import { useSite } from "@/lib/site-context"

const MORE_AFTER = 4

type HitRow = { id: string; kind: IndexEntryKind; text: string }

function HitList({ rows, strong }: { rows: HitRow[]; strong: boolean }) {
  return (
    <ul className="flex flex-col">
      {rows.map((row) => (
        <li
          key={row.id}
          className={cn(
            "flex min-h-8 items-center gap-2.5",
            strong ? "text-base font-medium" : "text-sm text-muted-foreground"
          )}
        >
          <KindIcon
            kind={row.kind}
            className={cn("size-4.5 shrink-0", strong && "text-primary")}
          />
          {row.text}
        </li>
      ))}
    </ul>
  )
}

function ResultShell({
  item,
  code,
  tone,
  children,
}: {
  item: SiteItem
  code: string
  tone: CodeTone
  children: ReactNode
}) {
  return (
    <ItemLink
      itemKey={item.key}
      className="group rounded-[min(var(--radius-4xl),24px)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="transition-colors group-hover:bg-muted/50">
        <CardHeader className="grid-cols-[auto_1fr] items-center gap-x-4">
          <CodeBadge code={code} tone={tone} size="lg" className="row-span-2" />
          {children}
        </CardHeader>
      </Card>
    </ItemLink>
  )
}

function hitRows(result: SearchResult): HitRow[] {
  return result.hits.map((h, i) => ({
    id: `${h.kind}-${h.room}-${h.name}-${i}`,
    kind: h.kind,
    text: `${h.room} · ${h.name}`,
  }))
}

function PortResult({ result }: { result: SearchResult }) {
  const rows = useMemo(() => hitRows(result), [result])
  const { item } = result
  if (item.type !== "port") return null
  const p = item.port
  const device = p?.device === "" ? "Not in use" : (p?.device ?? "")
  return (
    <ResultShell item={item} code={itemCode(item)} tone="port">
      <CardTitle className="text-lg">Patch port {item.n}</CardTitle>
      <CardDescription>
        {p ? `${device}${p.poe ? " · PoE" : ""}` : "Spare"}
      </CardDescription>
      {rows.length > 0 && (
        <CardContent className="col-span-2 px-0">
          <HitList rows={rows} strong={false} />
        </CardContent>
      )}
    </ResultShell>
  )
}

function otherRows(m: PanelModule, result: SearchResult): HitRow[] {
  const prefix = result.hits.length > 0 ? "Also off: " : ""
  return m.points
    .filter(
      (p) => !result.hits.some((h) => h.room === p.room && h.name === p.name)
    )
    .map((p) => ({
      id: p.id,
      kind: p.kind,
      text: `${prefix}${p.room} · ${p.name}`,
    }))
}

function BreakerResult({
  module: m,
  result,
}: {
  module: PanelModule
  result: SearchResult
}) {
  const { index } = useSite()
  const rows = useMemo(() => hitRows(result), [result])
  const others = useMemo(() => otherRows(m, result), [m, result])
  const shown = useMemo(() => others.slice(0, MORE_AFTER), [others])
  const meta = [
    m.label,
    locationOf(m),
    m.upstream ? `on ${m.upstream.code}` : "",
  ]
    .filter((part) => part !== "")
    .join(" · ")
  const fallback = m.upstream
    ? `Can't find it? ${m.upstream.code} cuts ${protectsRange(m.upstream, index)}. `
    : ""
  return (
    <ResultShell item={result.item} code={m.code} tone="breaker">
      <CardTitle className="text-lg">Switch off {m.code}</CardTitle>
      <CardDescription>{meta}</CardDescription>
      <CardContent className="col-span-2 flex flex-col gap-1 px-0 pt-3">
        <HitList rows={rows} strong />
        {shown.length > 0 && <HitList rows={shown} strong={false} />}
        {others.length > MORE_AFTER && (
          <p className="pl-7 text-sm text-muted-foreground">
            +{others.length - MORE_AFTER} more
          </p>
        )}
      </CardContent>
      <CardFooter className="col-span-2 px-0 text-sm text-muted-foreground">
        {fallback}Always check with a voltage tester.
      </CardFooter>
    </ResultShell>
  )
}

export function ResultCard({ result }: { result: SearchResult }) {
  const { item } = result
  if (item.type === "port") return <PortResult result={result} />
  const m = item.module
  if (m.type === "breaker") return <BreakerResult module={m} result={result} />
  return (
    <ResultShell item={item} code={m.code} tone={m.type}>
      <CardTitle className="text-lg">
        {m.label === "" ? m.code : m.label}
      </CardTitle>
      <CardDescription>{locationOf(m)}</CardDescription>
    </ResultShell>
  )
}
