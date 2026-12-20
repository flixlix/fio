import { RiFlashlightFill, RiRouterLine } from "@remixicon/react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import type { ReactNode } from "react"

import { ItemLink } from "@/components/item-link"
import { KindIcon } from "@/components/kind-icon"
import type {
  PanelModule,
  PointView,
  PortView,
  SiteItem,
} from "@workspace/core"
import { lowerFirst } from "@/data/text"

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

function Effect({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-muted px-4 py-3 text-sm leading-relaxed">
      {children}
    </p>
  )
}

function UpstreamLink({ module: m }: { module: PanelModule }) {
  const up = m.upstream
  if (!up) return null
  return (
    <>
      {" "}
      It also goes off with{" "}
      <ItemLink
        itemKey={up.key}
        className="font-medium underline underline-offset-4 hover:decoration-2"
      >
        {up.label === "" ? up.code : `${up.code} (${up.label})`}
      </ItemLink>
      .
    </>
  )
}

function PointList({ points }: { points: PointView[] }) {
  if (points.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Nothing linked to it yet.</p>
    )
  }
  return (
    <ul className="flex flex-col">
      {points.map((p) => (
        <li key={p.id} className="flex min-h-10 items-center gap-3 text-sm">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted">
            <KindIcon kind={p.kind} className="size-4 text-muted-foreground" />
          </span>
          <span className="min-w-0 flex-1 truncate">{p.name}</span>
          {p.room !== "" && (
            <span className="text-muted-foreground">{p.room}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

function BreakerBody({ module: m }: { module: PanelModule }) {
  return (
    <>
      <Effect>
        Switching {m.code} off cuts power to everything below.
        <UpstreamLink module={m} /> Check with a voltage tester before you touch
        any wires.
      </Effect>
      <Section title="Powers">
        <PointList points={m.points} />
      </Section>
    </>
  )
}

function ProtectedList({ breakers }: { breakers: PanelModule[] }) {
  if (breakers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No switches linked yet.</p>
    )
  }
  return (
    <ul className="flex flex-col">
      {breakers.map((b) => (
        <li key={b.id}>
          <ItemLink
            itemKey={b.key}
            className="-mx-2 flex min-h-10 items-center gap-3 rounded-lg px-2 text-sm hover:bg-muted"
          >
            <span className="w-9 font-semibold tabular-nums">{b.code}</span>
            <span className="min-w-0 truncate text-muted-foreground">
              {b.label}
            </span>
          </ItemLink>
        </li>
      ))}
    </ul>
  )
}

function RcdBody({ module: m }: { module: PanelModule }) {
  const n = m.protects.length
  return (
    <>
      <Effect>
        Switching {m.code} off cuts power to all {n} switch
        {n === 1 ? "" : "es"} it protects. If it trips again right after you
        reset it, switch those off, reset it, and switch them back on one at a
        time.
      </Effect>
      <Section title="Switches it protects">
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
    <Effect>
      Switching {m.code} off cuts power to the whole house. That includes the
      network cabinet, so Wi-Fi and cameras go off too.
    </Effect>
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
