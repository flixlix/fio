import {
  RiFridgeLine,
  RiLightbulbLine,
  RiPlugLine,
  RiRouterLine,
} from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"

import type { EntryKind } from "@/data/site-index"

export const KIND_ICONS: Record<EntryKind, RemixiconComponentType> = {
  light: RiLightbulbLine,
  socket: RiPlugLine,
  appliance: RiFridgeLine,
  data: RiRouterLine,
}

export const KIND_LABELS: Record<EntryKind, string> = {
  light: "Light",
  socket: "Socket",
  appliance: "Appliance",
  data: "Network jack",
}

export function KindIcon({
  kind,
  className,
}: {
  kind: EntryKind
  className?: string
}) {
  const Icon = KIND_ICONS[kind]
  return (
    <>
      <Icon aria-hidden className={className} />
      <span className="sr-only">{KIND_LABELS[kind]}</span>
    </>
  )
}
