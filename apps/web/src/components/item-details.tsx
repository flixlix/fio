import type { ElementType } from "react"

import { ItemActions } from "@/components/item-actions"
import { ModuleBody, PortBody } from "@/components/item-bodies"
import { PanelView } from "@/components/panel-view"
import { PatchView } from "@/components/patch-view"
import {
  capitalize,
  indexCabinetOf,
  indexPanelOf,
  itemCode,
  locationOf,
  positionInWords,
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
  const panel = indexPanelOf(index, m)
  const panelName = index.panels.length > 1 ? (panel?.panel.name ?? "") : ""
  return {
    title: m.label,
    meta: joinMeta([
      panelName,
      panel ? capitalize(positionInWords(panel, m)) : locationOf(m),
      m.rating,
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
      <div className="flex min-w-0 flex-col gap-1 pr-10">
        <p className="text-sm text-muted-foreground">{heading.meta}</p>
        <Title className="flex flex-wrap items-baseline gap-x-2.5 text-xl leading-tight font-semibold tracking-tight text-balance">
          <span className="tabular-nums">{itemCode(item)}</span>
          {heading.title !== "" && (
            <span className="font-medium text-foreground/80">
              {heading.title}
            </span>
          )}
        </Title>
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
