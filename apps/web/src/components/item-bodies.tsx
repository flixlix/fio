import {
  RiErrorWarningLine,
  RiFlashlightFill,
  RiRouterLine,
} from "@remixicon/react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import type { ReactNode } from "react"

import { CodeBadge } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { KindIcon } from "@/components/kind-icon"
import type { PanelModule, PointView, PortView } from "@/data/site-index"
import { protectsRange } from "@/data/site-search"
import type { SiteItem } from "@/data/site-search"
import { lowerFirst } from "@/data/text"
import { useSite } from "@/lib/site-context"

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

function PointsByRoom({ points }: { points: PointView[] }) {
  if (points.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
    )
  }
  const rooms = [...new Set(points.map((p) => p.room))]
  return (
    <div className="flex flex-col gap-3">
      {rooms.map((room) => (
        <div key={room} className="flex flex-col gap-1">
          <p className="text-sm font-medium">
            {room === "" ? "No room" : room}
          </p>
          <ul className="flex flex-col">
            {points
              .filter((p) => p.room === room)
              .map((p) => (
                <li
                  key={p.id}
                  className="flex min-h-9 items-center gap-2.5 text-sm"
                >
                  <KindIcon
                    kind={p.kind}
                    className="size-4 text-muted-foreground"
                  />
                  {p.name}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function BreakerBody({ module: m }: { module: PanelModule }) {
  const { index } = useSite()
  const fallback = m.upstream
    ? `Can't find it? ${m.upstream.code} cuts ${protectsRange(m.upstream, index)} together. `
    : ""
  return (
    <>
      <Alert>
        <RiErrorWarningLine />
        <AlertTitle>Switch off {m.code} to work on anything below</AlertTitle>
        <AlertDescription>
          {fallback}Check with a voltage tester before you touch any wires.
        </AlertDescription>
      </Alert>
      <Section
        title={`Feeds ${m.points.length} point${m.points.length === 1 ? "" : "s"}`}
      >
        <PointsByRoom points={m.points} />
      </Section>
    </>
  )
}

function ProtectedList({ breakers }: { breakers: PanelModule[] }) {
  if (breakers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No breakers assigned yet.</p>
    )
  }
  return (
    <ul className="flex flex-wrap gap-2">
      {breakers.map((b) => (
        <li key={b.id}>
          <ItemLink
            itemKey={b.key}
            className="flex min-h-11 items-center gap-2 rounded-2xl border px-2 py-1.5 pr-3 text-sm hover:bg-muted"
          >
            <CodeBadge code={b.code} tone="breaker" size="sm" />
            <span className="max-w-40 truncate">{b.label}</span>
          </ItemLink>
        </li>
      ))}
    </ul>
  )
}

function RcdBody({ module: m }: { module: PanelModule }) {
  return (
    <>
      <Alert>
        <RiErrorWarningLine />
        <AlertTitle>
          Tripping it cuts {m.protects.length} circuits at once
        </AlertTitle>
        <AlertDescription>
          If it trips again right after you reset it, switch off the breakers
          below, reset it, and switch them back on one at a time.
        </AlertDescription>
      </Alert>
      <Section title="Protects">
        <ProtectedList breakers={m.protects} />
      </Section>
    </>
  )
}

export function ModuleBody({ module: m }: { module: PanelModule }) {
  if (m.type === "breaker") return <BreakerBody module={m} />
  if (m.type === "rcd") return <RcdBody module={m} />
  if (m.type !== "main") return null
  return (
    <Alert>
      <RiErrorWarningLine />
      <AlertTitle>Cuts power to the whole house</AlertTitle>
      <AlertDescription>
        That includes the network cabinet, so Wi-Fi and cameras go off too.
      </AlertDescription>
    </Alert>
  )
}

function portSummary(p: PortView, n: number) {
  if (p.poe) {
    const device = lowerFirst(p.device === "" ? "device" : p.device)
    return {
      title: "Powered over the cable (PoE)",
      text: `Unplugging port ${n} switches the ${device} off.`,
    }
  }
  if (p.device !== "") {
    return {
      title: "Data only",
      text: "No breaker involved at the cabinet.",
    }
  }
  return {
    title: "Wired, nothing plugged in",
    text: "The jack is connected but no device is recorded.",
  }
}

function PortFacts({ port: p, n }: { port: PortView; n: number }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
      <dt className="text-muted-foreground">Leads to</dt>
      <dd>
        {p.room === "" ? "—" : p.room}
        {p.jack === "" ? "" : `, ${p.jack}`}
      </dd>
      <dt className="text-muted-foreground">Device</dt>
      <dd>{p.device === "" ? "Not in use" : p.device}</dd>
      <dt className="text-muted-foreground">Switch</dt>
      <dd>
        Port {n}
        {p.poe ? " · PoE" : ""}
      </dd>
    </dl>
  )
}

export function PortBody({
  item,
}: {
  item: Extract<SiteItem, { type: "port" }>
}) {
  const p = item.port
  if (!p) {
    return (
      <Alert>
        <RiRouterLine />
        <AlertTitle>Spare port</AlertTitle>
        <AlertDescription>Nothing is recorded for this port.</AlertDescription>
      </Alert>
    )
  }
  const summary = portSummary(p, item.n)
  return (
    <>
      <Alert>
        {p.poe ? <RiFlashlightFill /> : <RiRouterLine />}
        <AlertTitle>{summary.title}</AlertTitle>
        <AlertDescription>{summary.text}</AlertDescription>
      </Alert>
      <PortFacts port={p} n={item.n} />
    </>
  )
}
