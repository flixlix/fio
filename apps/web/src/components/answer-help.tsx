import { RiArrowRightSLine } from "@remixicon/react"
import {
  joinWords,
  nextTo,
  positionSentence,
  protectsRange,
  switchesToTry,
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

export function BurningSmell() {
  return <p>Burning smell or smoke? Leave it off and call an electrician.</p>
}

function Steps({ children }: { children: ReactNode }) {
  return (
    <ol className="flex list-decimal flex-col gap-1 pl-5 marker:text-muted-foreground">
      {children}
    </ol>
  )
}

export function ResetSteps({ sw, panel }: HelpProps) {
  const range = protectsRange(sw, panel)
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">If {sw.code} is down</h3>
      <Steps>
        <li>Unplug what you used last.</li>
        <li>
          Push {sw.code} all the way up. If it stays up, don&apos;t plug that
          thing back in.
        </li>
      </Steps>
      {range !== "" && (
        <>
          <h3 className="pt-2 font-semibold">If it drops again</h3>
          <Steps>
            <li>Switch off {range}.</li>
            <li>Push {sw.code} up.</li>
            <li>Switch them back on one by one.</li>
            <li>
              Leave off the one that makes {sw.code} drop. Not just one? Leave{" "}
              {sw.code} off.
            </li>
            <li>Call an electrician.</li>
          </Steps>
        </>
      )}
      <BurningSmell />
    </div>
  )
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

function NoPower(props: PickedProps) {
  const { sw, panel } = props
  const rcd = sw.upstream
  const above = rcd ?? panel.switches.find((m) => m.type === "main")
  if (!above) return null
  return (
    <Help title={`${nameOf(props)} has no power`}>
      <p>
        Is {sw.code} up? Then look at {above.code},{" "}
        {rcd && "the one with the test button, "}
        {nextTo(panel, sw, above)}.
      </p>
      {rcd && <ResetSteps sw={rcd} panel={panel} />}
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
