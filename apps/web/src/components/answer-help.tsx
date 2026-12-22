import { RiArrowRightSLine } from "@remixicon/react"
import {
  joinWords,
  nextTo,
  protectsRange,
  switchesToTry,
} from "@workspace/core"
import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import type { ReactNode } from "react"

import { WrongSwitch } from "@/components/switch-edit/wrong-switch"
import { useSite } from "@/lib/site-context"

type HelpProps = { sw: PanelSwitch; panel: PanelIndex }

export function BurningSmell() {
  return <p>Burning smell or smoke? Leave it off and call an electrician.</p>
}

export function ResetSteps({ sw, panel }: HelpProps) {
  const range = protectsRange(sw, panel)
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">If {sw.code} is down</h3>
      <ol className="flex list-decimal flex-col gap-1 pl-5 marker:text-muted-foreground">
        <li>Unplug what you used last.</li>
        <li>Push {sw.code} all the way up.</li>
        {range !== "" && (
          <li>
            If it drops again, switch off {range}, push {sw.code} up, then
            switch them back on one by one. Leave the one that drops it off and
            call an electrician.
          </li>
        )}
      </ol>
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

function StillOn({ sw, panel, picked }: HelpProps & { picked: ThingView[] }) {
  const { canEdit } = useSite()
  const things = picked.length === 0 ? sw.things : picked
  const others = switchesToTry(panel, sw, things).map((m) => m.code)
  const main = panel.switches.find((m) => m.type === "main")
  const [thing] = picked
  return (
    <Help title="It still has power">
      {others.length > 0 && (
        <p>
          Switch {sw.code} back on, then try {joinWords(others, "or")}.
        </p>
      )}
      {canEdit && thing && <WrongSwitch panel={panel} sw={sw} thing={thing} />}
      {main && (
        <p>
          To be sure, switch off {main.code}, the main switch,{" "}
          {nextTo(panel, sw, main)}. Everything goes off.
        </p>
      )}
    </Help>
  )
}

function NoPower({ sw, panel }: HelpProps) {
  const rcd = sw.upstream
  const above = rcd ?? panel.switches.find((m) => m.type === "main")
  if (!above) return null
  return (
    <Help title="It has no power">
      <p>
        Is {sw.code} up? Then look at {above.code}, {nextTo(panel, sw, above)}.
      </p>
      {rcd && <ResetSteps sw={rcd} panel={panel} />}
    </Help>
  )
}

export function AnswerHelp(props: HelpProps & { picked: ThingView[] }) {
  return (
    <div className="flex flex-col divide-y border-y">
      <StillOn {...props} />
      <NoPower sw={props.sw} panel={props.panel} />
    </div>
  )
}
