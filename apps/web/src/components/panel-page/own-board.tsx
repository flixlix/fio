import type { PanelIndex } from "@workspace/core"

import { Board } from "@/components/editor/panel-editor-board"
import { useSwitches } from "@/components/editor/use-feeding"
import { useOpenSwitch } from "@/components/panel-page/use-open-switch"
import { usePanelFeeds } from "@/lib/panel-feeds"
import { usePanelMode } from "@/lib/panel-page"
import { usePanelPeek } from "@/lib/panel-peek"
import { useSite } from "@/lib/site-context"

export function OwnBoard({
  panel,
  selectedKey,
}: {
  panel: PanelIndex
  selectedKey: string
}) {
  const { index } = useSite()
  const { editing } = usePanelMode()
  const { peekedId, peek } = usePanelPeek()
  const { feeding, gestures } = usePanelFeeds()
  const openSwitch = useOpenSwitch()
  const pinnedId = index.byKey.get(selectedKey)?.id ?? null
  const shownId = pinnedId ?? (editing ? "" : peekedId)
  return (
    <Board
      panel={panel.panel}
      editing={editing}
      pinnedId={pinnedId}
      shown={useSwitches().find((sw) => sw.id === shownId) ?? null}
      feeding={feeding}
      gestures={gestures}
      onSelect={openSwitch}
      onPeek={peek}
    />
  )
}
