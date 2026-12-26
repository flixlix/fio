import { RiArrowRightSLine } from "@remixicon/react"
import {
  joinWords,
  positionSentence,
  powerPath,
  switchesToTry,
  wayTo,
} from "@workspace/core"
import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import { useMemo } from "react"
import type { ReactNode } from "react"

import { WrongSwitch } from "@/components/switch-edit/wrong-switch"
import { useSite } from "@/lib/site-context"

type HelpProps = { sw: PanelSwitch; panel: PanelIndex }
type PickedProps = HelpProps & { picked: ThingView[] }

function nameOf({ sw, picked }: PickedProps) {
  const [only, ...rest] = picked.length > 0 ? picked : sw.things
  return only && rest.length === 0 ? only.name : "Something"
}

function Help({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-1 rounded-lg font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {title}
        <RiArrowRightSLine
          aria-hidden
          className="size-5 text-muted-foreground transition-transform group-open:rotate-90"
        />
      </summary>
      <div className="flex flex-col gap-4 pb-4">{children}</div>
    </details>
  )
}

function StillOn(props: PickedProps) {
  const { sw, panel, picked } = props
  const { canEdit } = useSite()
  const things = picked.length === 0 ? sw.things : picked
  const others = useMemo(
    () => switchesToTry(panel, sw, things),
    [panel, sw, things]
  )
  const main = panel.switches.find((m) => m.type === "main")
  const [thing, ...more] = things
  return (
    <Help title={`${nameOf(props)} still has power`}>
      {others.length > 0 && (
        <p>
          Switch {sw.code} back on, then try{" "}
          {joinWords(
            others.map((m) => m.code),
            "or"
          )}
          .
        </p>
      )}
      {canEdit && thing && more.length === 0 && (
        <WrongSwitch panel={panel} sw={sw} thing={thing} likely={others} />
      )}
      {main && (
        <p>
          To be sure, switch off {main.code}, the main switch,{" "}
          {positionSentence(panel, main, 1).slice(0, -1).toLowerCase()}.
          Everything goes off.
        </p>
      )}
    </Help>
  )
}

function NextUp({ from, to }: { from: PanelSwitch; to: PanelSwitch }) {
  const { index } = useSite()
  return (
    <p>
      Is {from.code} up? Then look at {to.code},{" "}
      {to.type === "rcd" && "the one with the test button, "}
      {to.type === "main" && "the main switch, "}
      {wayTo(index, from, to)}.
    </p>
  )
}

function NoPower(props: PickedProps) {
  const { sw } = props
  const { index } = useSite()
  const path = powerPath(index, sw)
  const [first, ...further] = path
  if (!first) return null
  return (
    <Help title={`${nameOf(props)} has no power`}>
      <NextUp from={sw} to={first} />
      {further.map((to, i) => (
        <NextUp key={to.id} from={path[i] ?? sw} to={to} />
      ))}
    </Help>
  )
}

export function AnswerHelp(props: PickedProps) {
  return (
    <div className="flex flex-col divide-y border-t">
      <StillOn {...props} />
      <NoPower {...props} />
    </div>
  )
}
