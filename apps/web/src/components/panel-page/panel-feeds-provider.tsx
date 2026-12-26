import { useMemo, useState } from "react"
import type { ReactNode } from "react"

import { useFeedGestures } from "@/components/editor/use-feed-gestures"
import { useFeeding, useSwitches } from "@/components/editor/use-feeding"
import { PanelFeedsContext } from "@/lib/panel-feeds"
import { usePanelMode } from "@/lib/panel-page"
import { useSelection } from "@/lib/selection"

export function PanelFeedsProvider({ children }: { children: ReactNode }) {
  const { item } = useSelection()
  const { editing } = usePanelMode()
  const switches = useSwitches()
  const selectedId = item?.id ?? ""
  const feeding = useFeeding(
    switches.find((sw) => sw.id === selectedId) ?? null
  )
  const gestures = useFeedGestures(feeding, item?.id ?? null, editing)
  const [previousId, setPreviousId] = useState(selectedId)
  if (previousId !== selectedId) {
    setPreviousId(selectedId)
    if (previousId !== "") feeding.setMode(null)
  }
  const value = useMemo(() => ({ feeding, gestures }), [feeding, gestures])
  return <PanelFeedsContext value={value}>{children}</PanelFeedsContext>
}
