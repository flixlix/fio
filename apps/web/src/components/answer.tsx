import {
  capitalize,
  fedText,
  indexPanelOf,
  joinWords,
  mapsThings,
  positionSentence,
  shortThingName,
  wayTo,
} from "@workspace/core"
import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import { useMemo } from "react"
import type { ElementType } from "react"

import { CopyListButton } from "@/components/copy-list-button"
import { ListSection } from "@/components/list-section"
import { PanelRelation } from "@/components/panel-page/panel-relation"
import { RowStrip } from "@/components/row-strip"
import { SafetyNote } from "@/components/safety-note"
import { LabelSection } from "@/components/switch-edit/label-section"
import { SwitchFeeds } from "@/components/switch-feeds"
import { ItemRow } from "@/components/switch-rows"
import { useMediaQuery } from "@/lib/hooks"
import { useOnDrawingPage } from "@/lib/drawing-page"
import { useSite } from "@/lib/site-context"
import { switchName, typeName } from "@/lib/switch-names"
import { sharedRoom } from "@/lib/things"

type BodyProps = { sw: PanelSwitch; panel: PanelIndex; picked: ThingView[] }

function eyebrow(sw: PanelSwitch, picked: ThingView[], canEdit: boolean) {
  if (picked.length === 0) {
    const name = sw.label === "" || canEdit ? typeName(sw) : sw.label
    const hint = sw.type === "rcd" ? "the one with the test button" : ""
    return [name, hint, sw.rating].filter((part) => part !== "").join(" · ")
  }
  const room = sharedRoom(picked)
  return [joinWords(picked.map((t) => shortThingName(t.name, room))), room]
    .filter((part) => part !== "")
    .join(" · ")
}

function Feeder({ sw }: { sw: PanelSwitch }) {
  if (sw.feeds.length === 0) return null
  return (
    <>
      <ListSection
        title={sw.things.length > 0 ? "Also turns off" : "Turns off"}
      >
        {sw.feeds.map((fed) => (
          <ItemRow
            key={fed.id}
            itemKey={fed.key}
            code={fed.code}
            tone={fed.type}
            title={switchName(fed) || "Nothing recorded yet"}
          />
        ))}
      </ListSection>
      <div>
        <CopyListButton text={fedText(sw)} />
      </div>
    </>
  )
}

function FedBy({ sw }: { sw: PanelSwitch }) {
  const { index } = useSite()
  if (!sw.feeder) return null
  return (
    <ListSection title="Fed by">
      <ItemRow
        itemKey={sw.feeder.key}
        code={sw.feeder.code}
        tone={sw.feeder.type}
        title={switchName(sw.feeder)}
        detail={capitalize(wayTo(index, sw, sw.feeder))}
      />
    </ListSection>
  )
}

function Things({ sw, panel, picked }: BodyProps) {
  if (!mapsThings(sw)) return null
  return (
    <SwitchFeeds key={sw.id} sw={sw} panel={panel} picked={picked}>
      {sw.things.length > 0 && <SafetyNote />}
    </SwitchFeeds>
  )
}

function useConnects() {
  const { canEdit } = useSite()
  const onPanel = useOnDrawingPage()
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  return canEdit && onPanel && isDesktop
}

function AnswerBody({ sw, panel, picked }: BodyProps) {
  const connects = useConnects()
  return (
    <>
      {sw.type === "main" && <p>Cuts power to everything on this panel.</p>}
      <Things sw={sw} panel={panel} picked={picked} />
      {connects && <PanelRelation sw={sw} />}
      {!connects && <Feeder sw={sw} />}
      {!connects && <FedBy sw={sw} />}
      {sw.type === "main" && <SafetyNote />}
    </>
  )
}

export function Answer({
  sw,
  things,
  title: Title,
  drawing,
}: {
  sw: PanelSwitch
  things: readonly string[]
  title: ElementType
  drawing: boolean
}) {
  const { index, canEdit } = useSite()
  const panel = indexPanelOf(index, sw)
  const picked = useMemo(
    () => sw.things.filter((thing) => things.includes(thing.id)),
    [sw.things, things]
  )
  if (!panel) return null
  const above = eyebrow(sw, picked, canEdit)
  return (
    <>
      <div className="flex flex-col gap-1 pr-10">
        {above !== "" && <p className="text-muted-foreground">{above}</p>}
        <Title className="text-4xl leading-tight font-semibold tracking-tight tabular-nums">
          {sw.code}
        </Title>
        <p className="text-lg">
          {positionSentence(panel, sw, index.panels.length)}
        </p>
      </div>
      <div aria-hidden className={drawing ? "" : "lg:hidden"}>
        <RowStrip panel={panel} row={sw.row} activeKey={sw.key} />
      </div>
      {canEdit && <LabelSection key={sw.id} sw={sw} />}
      <AnswerBody sw={sw} panel={panel} picked={picked} />
    </>
  )
}
