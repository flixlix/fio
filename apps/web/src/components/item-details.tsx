import type { ElementType } from "react"

import { CodeBadge } from "@/components/code-badge"
import { itemTone } from "@/components/code-tone"
import { ItemActions } from "@/components/item-actions"
import { ModuleBody, PortBody } from "@/components/item-bodies"
import { PanelView } from "@/components/panel-view"
import { PatchView } from "@/components/patch-view"
import {
  indexCabinetOf,
  indexPanelOf,
  itemCode,
  locationOf,
} from "@workspace/core"
import type { PanelModule, SiteIndex, SiteItem } from "@workspace/core"
import { useOnDrawingPage } from "@/lib/drawing-page"
import { useSite } from "@/lib/site-context"

type PortItem = Extract<SiteItem, { type: "port" }>

function joinMeta(parts: string[]) {
  return parts.filter((part) => part !== "").join(" · ")
}

function cabinetLabel(index: SiteIndex, cabinetId: string) {
  if (index.cabinets.length <= 1) return ""
  return indexCabinetOf(index, cabinetId)?.cabinet.name ?? ""
}

function portTitle(item: PortItem) {
  const p = item.port
  if (!p) return `Port ${item.n}`
  return p.jack === "" ? p.room : `${p.room} · ${p.jack}`
}

function portHeading(index: SiteIndex, item: PortItem) {
  return {
    title: portTitle(item),
    meta: joinMeta([
      cabinetLabel(index, item.cabinetId),
      `Patch port ${item.n} → switch port ${item.n}`,
      item.port?.poe === true ? "PoE" : "",
    ]),
  }
}

function moduleHeading(index: SiteIndex, m: PanelModule) {
  const panelName =
    index.panels.length > 1 ? (indexPanelOf(index, m)?.panel.name ?? "") : ""
  return {
    title: m.label === "" ? m.code : m.label,
    meta: joinMeta([
      panelName,
      m.rating,
      locationOf(m),
      m.upstream ? `on ${m.upstream.code}` : "",
    ]),
  }
}

function ItemDrawing({ item }: { item: SiteItem }) {
  const { index } = useSite()
  const onPage = useOnDrawingPage(item)
  if (onPage) return null
  if (item.type === "module") {
    const panel = indexPanelOf(index, item.module)
    return panel && <PanelView panel={panel} selectedKey={item.key} mini />
  }
  const cabinet = indexCabinetOf(index, item.cabinetId)
  return cabinet && <PatchView cabinet={cabinet} selectedKey={item.key} mini />
}

export function ItemDetails({
  item,
  title: Title = "h2",
}: {
  item: SiteItem
  title?: ElementType
}) {
  const { index } = useSite()
  const heading =
    item.type === "port"
      ? portHeading(index, item)
      : moduleHeading(index, item.module)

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
      <ItemDrawing item={item} />
      {item.type === "module" ? (
        <ModuleBody module={item.module} />
      ) : (
        <PortBody item={item} />
      )}
      <ItemActions item={item} />
    </div>
  )
}
