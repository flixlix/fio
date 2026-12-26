import {
  indexPanelOf,
  joinWords,
  positionSentence,
  sharedFeeder,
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

function CheckFirst({ feeder }: { feeder: PanelSwitch }) {
  return (
    <ListSection title="Everything went dark?">
      <ItemRow
        itemKey={feeder.key}
        code={feeder.code}
        tone={feeder.type}
        title={`Check ${feeder.code} first`}
        detail={useDetail(feeder)}
      />
    </ListSection>
  )
}

export function WholeRoom({ switches }: { switches: RoomSwitch[] }) {
  const feeder = sharedFeeder(switches.map((entry) => entry.sw))
  const count = switches.length === 2 ? "both" : `all ${switches.length}`
  return (
    <>
      <ListSection title={`Switch off ${count}`}>
        {switches.map((entry) => (
          <RoomSwitchRow key={entry.sw.id} entry={entry} />
        ))}
      </ListSection>
      {feeder && <CheckFirst feeder={feeder} />}
      <SafetyNote />
    </>
  )
}
