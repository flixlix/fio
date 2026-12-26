import { feedMarks } from "@workspace/core"
import type { PanelIndex, Switch } from "@workspace/core"

import { Board } from "@/components/editor/panel-editor-board"
import { useSwitches } from "@/components/editor/use-feeding"
import { useOpenSwitch } from "@/components/panel-page/use-open-switch"
import { usePanelFeeds } from "@/lib/panel-feeds"
import { usePanelMode } from "@/lib/panel-page"
import { useSite } from "@/lib/site-context"
import { tileWords } from "@/lib/switch-names"

const noMarks: ReadonlyMap<string, string> = new Map()

export function OwnBoard({
  panel,
  selectedKey,
}: {
  panel: PanelIndex
  selectedKey: string
}) {
  const { index } = useSite()
  const { editing } = usePanelMode()
  const { feeding, gestures } = usePanelFeeds()
  const openSwitch = useOpenSwitch()
  const picked = index.byKey.get(selectedKey)
  const selectedId = picked?.id ?? null
  const wordsOf = (sw: Switch) => {
    const view = panel.switches.find((other) => other.id === sw.id)
    return view ? tileWords(view) : { where: "", what: sw.label }
  }
  return (
    <Board
      wordsOf={wordsOf}
      panel={panel.panel}
      editing={editing}
      selected={useSwitches().find((sw) => sw.id === selectedId) ?? null}
      marks={picked ? feedMarks(picked) : noMarks}
      feeding={feeding}
      gestures={gestures}
      onSelect={openSwitch}
    />
  )
}
