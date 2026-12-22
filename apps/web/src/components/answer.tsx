import {
  feedsInWords,
  indexPanelOf,
  joinWords,
  positionSentence,
  rcdText,
} from "@workspace/core"
import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import { useMemo } from "react"
import type { ElementType } from "react"

import { AnswerHelp, ResetSteps } from "@/components/answer-help"
import { CopyListButton } from "@/components/copy-list-button"
import { ListSection } from "@/components/list-section"
import { RowStrip } from "@/components/row-strip"
import { SafetyNote } from "@/components/safety-note"
import { SwitchFeeds } from "@/components/switch-feeds"
import { ItemRow } from "@/components/switch-rows"
import { useSite } from "@/lib/site-context"
import { TYPE_NAMES } from "@/lib/switch-names"
import { sharedRoom } from "@/lib/things"

type BodyProps = { sw: PanelSwitch; panel: PanelIndex; picked: ThingView[] }

function eyebrow(sw: PanelSwitch, picked: ThingView[]) {
  if (picked.length === 0) {
    const name = sw.label === "" ? TYPE_NAMES[sw.type] : sw.label
    const hint = sw.type === "rcd" ? "the one with the test button" : ""
    return [name, hint, sw.rating].filter((part) => part !== "").join(" · ")
  }
  return [joinWords(picked.map((thing) => thing.name)), sharedRoom(picked)]
    .filter((part) => part !== "")
    .join(" · ")
}

function BreakerAnswer({ sw, panel, picked }: BodyProps) {
  return (
    <SwitchFeeds key={sw.id} sw={sw} panel={panel} picked={picked}>
      {sw.things.length > 0 && (
        <>
          <SafetyNote />
          <AnswerHelp sw={sw} panel={panel} picked={picked} />
        </>
      )}
    </SwitchFeeds>
  )
}

function RcdAnswer({ sw, panel }: { sw: PanelSwitch; panel: PanelIndex }) {
  return (
    <>
      <ResetSteps sw={sw} panel={panel} />
      {sw.protects.length > 0 && (
        <ListSection title="Turns off">
          {sw.protects.map((breaker) => (
            <ItemRow
              key={breaker.id}
              itemKey={breaker.key}
              code={breaker.code}
              tone={breaker.type}
              title={feedsInWords(breaker) || "Nothing recorded yet"}
            />
          ))}
        </ListSection>
      )}
      {sw.protects.length > 0 && (
        <div>
          <CopyListButton text={rcdText(sw)} />
        </div>
      )}
    </>
  )
}

function AnswerBody(props: BodyProps) {
  const { type } = props.sw
  if (type === "breaker") return <BreakerAnswer {...props} />
  if (type === "rcd") return <RcdAnswer sw={props.sw} panel={props.panel} />
  if (type === "other") return null
  return (
    <>
      <p>Cuts power to everything on this panel.</p>
      <SafetyNote />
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
  const { index } = useSite()
  const panel = indexPanelOf(index, sw)
  const picked = useMemo(
    () => sw.things.filter((thing) => things.includes(thing.id)),
    [sw.things, things]
  )
  if (!panel) return null
  return (
    <>
      <div className="flex flex-col gap-1 pr-10">
        <p className="text-muted-foreground">{eyebrow(sw, picked)}</p>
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
      <AnswerBody sw={sw} panel={panel} picked={picked} />
    </>
  )
}
