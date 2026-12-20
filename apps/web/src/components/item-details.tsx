import {
  RiCheckLine,
  RiErrorWarningLine,
  RiFlashlightFill,
  RiLayoutGridLine,
  RiLinkM,
  RiRouterLine,
  RiSparkling2Line,
} from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { useState } from "react"
import type { ElementType, ReactNode } from "react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"

import { CodeBadge, itemCode, itemTone } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { KindIcon } from "@/components/kind-icon"
import { PanelView } from "@/components/panel-view"
import { PatchView } from "@/components/patch-view"
import {
  cabinetOf,
  locationOf,
  lowerFirst,
  panelOf,
  protectsRange,
} from "@/data/site-index"
import type { Item, PanelModule, PointView, SiteIndex } from "@/data/site-index"
import { useSite } from "@/lib/site-context"

export function ItemDetails({
  item,
  title: Title = "h2",
}: {
  item: Item
  title?: ElementType
}) {
  const { index } = useSite()
  const heading = headingFor(index, item)
  const panel = item.type === "module" ? panelOf(index, item.module) : null
  const cabinet = item.type === "port" ? cabinetOf(index, item.cabinetId) : null

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4 pr-10">
        <CodeBadge code={itemCode(item)} tone={itemTone(item)} size="lg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <Title className="text-xl leading-tight font-semibold tracking-tight text-balance">
            {heading.title}
          </Title>
          <p className="text-sm text-muted-foreground">{heading.meta}</p>
        </div>
      </div>

      {panel && <PanelView panel={panel} selectedKey={item.key} mini />}
      {cabinet && <PatchView cabinet={cabinet} selectedKey={item.key} mini />}

      {item.type === "module" ? (
        <ModuleBody module={item.module} />
      ) : (
        <PortBody item={item} />
      )}

      <Actions item={item} />
    </div>
  )
}

function headingFor(index: SiteIndex, item: Item) {
  if (item.type === "port") {
    const p = item.port
    const cabinet =
      index.cabinets.length > 1 ? cabinetOf(index, item.cabinetId) : null
    return {
      title: p ? `${p.room}${p.jack ? ` · ${p.jack}` : ""}` : `Port ${item.n}`,
      meta: [
        cabinet?.cabinet.name,
        `Patch port ${item.n} → switch port ${item.n}`,
        p?.poe ? "PoE" : "",
      ]
        .filter(Boolean)
        .join(" · "),
    }
  }
  const m = item.module
  const meta = [
    index.panels.length > 1 ? panelOf(index, m)?.panel.name : "",
    m.rating,
    locationOf(m),
    m.upstream ? `on ${m.upstream.code}` : "",
  ]
    .filter(Boolean)
    .join(" · ")
  return { title: m.label || m.code, meta }
}

function ModuleBody({ module: m }: { module: PanelModule }) {
  const { index } = useSite()
  if (m.type === "breaker") {
    return (
      <>
        <Alert>
          <RiErrorWarningLine />
          <AlertTitle>Switch off {m.code} to work on anything below</AlertTitle>
          <AlertDescription>
            {m.upstream
              ? `Can't find it? ${m.upstream.code} cuts ${protectsRange(m.upstream, index)} together. `
              : ""}
            Check with a voltage tester before you touch any wires.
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
  if (m.type === "rcd") {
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
          {m.protects.length ? (
            <ul className="flex flex-wrap gap-2">
              {m.protects.map((b) => (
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
          ) : (
            <p className="text-sm text-muted-foreground">
              No breakers assigned yet.
            </p>
          )}
        </Section>
      </>
    )
  }
  if (m.type === "main") {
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
  return null
}

function PortBody({ item }: { item: Extract<Item, { type: "port" }> }) {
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
  return (
    <>
      <Alert>
        {p.poe ? <RiFlashlightFill /> : <RiRouterLine />}
        <AlertTitle>
          {p.poe
            ? "Powered over the cable (PoE)"
            : p.device
              ? "Data only"
              : "Wired, nothing plugged in"}
        </AlertTitle>
        <AlertDescription>
          {p.poe
            ? `Unplugging port ${item.n} switches the ${lowerFirst(p.device || "device")} off.`
            : p.device
              ? "No breaker involved at the cabinet."
              : "The jack is connected but no device is recorded."}
        </AlertDescription>
      </Alert>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Leads to</dt>
        <dd>
          {p.room || "—"}
          {p.jack ? `, ${p.jack}` : ""}
        </dd>
        <dt className="text-muted-foreground">Device</dt>
        <dd>{p.device || "Not in use"}</dd>
        <dt className="text-muted-foreground">Switch</dt>
        <dd>
          Port {item.n}
          {p.poe ? " · PoE" : ""}
        </dd>
      </dl>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

function PointsByRoom({ points }: { points: PointView[] }) {
  if (!points.length) {
    return (
      <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
    )
  }
  const rooms = [...new Set(points.map((p) => p.room))]
  return (
    <div className="flex flex-col gap-3">
      {rooms.map((room) => (
        <div key={room} className="flex flex-col gap-1">
          <p className="text-sm font-medium">{room || "No room"}</p>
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

function Actions({ item }: { item: Item }) {
  const { siteId } = useSite()
  const [copied, setCopied] = useState(false)
  const isPort = item.type === "port"
  const code = itemCode(item)
  const question = isPort
    ? `What is on ${item.key}?`
    : `What goes dark when I switch off ${item.key}?`

  const copy = async () => {
    const path = isPort
      ? `/s/${siteId}/p/${encodeURIComponent(item.key.slice(1))}`
      : `/s/${siteId}/b/${encodeURIComponent(item.key)}`
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <Button
        variant="outline"
        size="lg"
        className="h-11"
        render={
          <Link
            to={isPort ? "/s/$siteId/ports" : "/s/$siteId/panel"}
            params={{ siteId }}
            search={{ item: item.key }}
          />
        }
      >
        {isPort ? (
          <RiRouterLine data-icon="inline-start" />
        ) : (
          <RiLayoutGridLine data-icon="inline-start" />
        )}
        {isPort ? "Show on patch panel" : "Show on panel"}
      </Button>
      <Button
        variant="outline"
        size="lg"
        className="h-11"
        render={
          <Link
            to="/s/$siteId/ask"
            params={{ siteId }}
            search={{ q: question }}
          />
        }
      >
        <RiSparkling2Line data-icon="inline-start" />
        Ask
      </Button>
      <Button
        variant="ghost"
        size="lg"
        className="col-span-2 h-11"
        onClick={copy}
      >
        {copied ? (
          <RiCheckLine data-icon="inline-start" />
        ) : (
          <RiLinkM data-icon="inline-start" />
        )}
        {copied ? "Link copied" : `Copy link to ${code}`}
      </Button>
    </div>
  )
}
