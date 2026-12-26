import type { PanelSwitch } from "@workspace/core"

import { FeedSections } from "@/components/editor/panel-feeds"
import { PickBar } from "@/components/editor/pick-bar"
import { useSwitches } from "@/components/editor/use-feeding"
import { useOpenSwitch } from "@/components/panel-page/use-open-switch"
import { usePanelFeeds } from "@/lib/panel-feeds"

export function PanelRelation({ sw }: { sw: PanelSwitch }) {
  const openSwitch = useOpenSwitch()
  const { feeding, gestures } = usePanelFeeds()
  const shown = useSwitches().find((other) => other.id === sw.id)
  if (!shown) return null
  return (
    <FeedSections
      sw={shown}
      feeding={feeding}
      canDrop={gestures.drag !== null && gestures.drag.id !== sw.id}
      onSelect={openSwitch}
    />
  )
}

export function PhonePickBar({ sw }: { sw: PanelSwitch }) {
  const { feeding } = usePanelFeeds()
  const shown = useSwitches().find((other) => other.id === sw.id)
  return shown ? <PickBar sw={shown} feeding={feeding} /> : null
}
