import { Link } from "@tanstack/react-router"
import { indexCabinetOf, lowerFirst } from "@workspace/core"
import type { PortView, SiteItem } from "@workspace/core"
import { useMemo } from "react"
import type { ElementType } from "react"

import { EditPort } from "@/components/edit-port"
import { PatchView } from "@/components/patch-view"
import { portDevice, portTitle } from "@/lib/ports"
import { Chevron } from "@/components/switch-rows"
import { useSite } from "@/lib/site-context"

type PortItem = Extract<SiteItem, { type: "port" }>

function explain(port: PortView | null, n: number) {
  if (!port) return "Nothing is recorded for this port."
  if (port.poe) {
    const device = lowerFirst(port.device === "" ? "device" : port.device)
    return `Powered over the cable (PoE). Unplugging port ${n} switches the ${device} off.`
  }
  if (port.device !== "") return "Data only. No breaker involved."
  return "Wired, but nothing is plugged in at the wall."
}

function RoomLink({ room }: { room: { name: string; slug: string } }) {
  const { siteId } = useSite()
  const params = useMemo(
    () => ({ siteId, room: room.slug }),
    [siteId, room.slug]
  )
  return (
    <Link
      to="/s/$siteId/r/$room"
      params={params}
      className="flex min-h-11 items-center justify-between rounded-lg font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      Everything in {room.name}
      <Chevron />
    </Link>
  )
}

export function PortAnswer({
  item,
  title: Title,
  drawing,
}: {
  item: PortItem
  title: ElementType
  drawing: boolean
}) {
  const { index, canEdit } = useSite()
  const cabinet = indexCabinetOf(index, item.cabinetId)
  const room = index.roomById.get(item.port?.roomId ?? "")
  const where = index.cabinets.length > 1 ? (cabinet?.cabinet.name ?? "") : ""
  return (
    <>
      <div className="flex flex-col gap-1 pr-10">
        <p className="text-muted-foreground">
          {[where, portDevice(item.port)].filter((p) => p !== "").join(" · ")}
        </p>
        <Title className="text-4xl leading-tight font-semibold tracking-tight tabular-nums">
          P{item.n}
        </Title>
        <p className="text-lg">{portTitle(item.port, item.n)}</p>
      </div>
      {cabinet && (
        <PatchView
          cabinet={cabinet}
          selectedKey={item.key}
          mini
          className={drawing ? "" : "lg:hidden"}
        />
      )}
      <p className="text-muted-foreground">{explain(item.port, item.n)}</p>
      {room && <RoomLink room={room} />}
      {canEdit && <EditPort cabinetId={item.cabinetId} n={item.n} />}
    </>
  )
}
