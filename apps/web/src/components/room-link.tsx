import { Link } from "@tanstack/react-router"
import type { RoomView } from "@workspace/core"
import { useMemo } from "react"

import { LIST_ROW } from "@/components/list-row"
import { Chevron } from "@/components/switch-rows"
import { useSite } from "@/lib/site-context"

export function RoomLink({ room }: { room: RoomView }) {
  const { siteId } = useSite()
  const params = useMemo(
    () => ({ siteId, room: room.slug }),
    [siteId, room.slug]
  )
  return (
    <li>
      <Link to="/s/$siteId/r/$room" params={params} className={LIST_ROW}>
        <span className="min-w-0 flex-1 truncate">{room.name}</span>
        <Chevron />
      </Link>
    </li>
  )
}
