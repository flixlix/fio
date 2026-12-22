import {
  indexPanelOf,
  joinWords,
  positionSentence,
  sharedRcd,
} from "@workspace/core"
import type { PanelSwitch, RoomSwitch } from "@workspace/core"
import { useMemo } from "react"

import { ListSection } from "@/components/list-section"
import { SafetyNote } from "@/components/safety-note"
import { ItemRow } from "@/components/switch-rows"
import { useSite } from "@/lib/site-context"

function useDetail(sw: PanelSwitch) {
  const { index } = useSite()
  const panel = indexPanelOf(index, sw)
  if (!panel) return ""
  return positionSentence(panel, sw, index.panels.length).slice(0, -1)
}

function RoomSwitchRow({ entry: { sw, things } }: { entry: RoomSwitch }) {
  const ids = useMemo(() => things.map((thing) => thing.id), [things])
  return (
    <ItemRow
      itemKey={sw.key}
      code={sw.code}
      tone={sw.type}
      title={joinWords(things.map((thing) => thing.name))}
      detail={useDetail(sw)}
      things={ids}
    />
  )
}

function CheckFirst({ rcd }: { rcd: PanelSwitch }) {
  return (
    <ListSection title="Everything went dark?">
      <ItemRow
        itemKey={rcd.key}
        code={rcd.code}
        tone={rcd.type}
        title={`Check ${rcd.code} first`}
        detail={useDetail(rcd)}
      />
    </ListSection>
  )
}

export function WholeRoom({ switches }: { switches: RoomSwitch[] }) {
  const rcd = sharedRcd(switches.map((entry) => entry.sw))
  const count = switches.length === 2 ? "both" : `all ${switches.length}`
  return (
    <>
      <ListSection title={`Switch off ${count}`}>
        {switches.map((entry) => (
          <RoomSwitchRow key={entry.sw.id} entry={entry} />
        ))}
      </ListSection>
      {rcd && <CheckFirst rcd={rcd} />}
      <SafetyNote />
    </>
  )
}
