import { RiArrowRightSLine } from "@remixicon/react"
import { nextTo } from "@workspace/core"
import type { PanelIndex, PanelSwitch } from "@workspace/core"

export function ResetSteps({ code }: { code: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">If {code} is down</h3>
      <ol className="flex list-decimal flex-col gap-1 pl-5 marker:text-muted-foreground">
        <li>Unplug what you used last.</li>
        <li>Push {code} all the way up.</li>
        <li>
          If it drops again, switch off the breakers behind it, push it up, then
          switch them on one by one. Leave the one that drops it off and call an
          electrician.
        </li>
      </ol>
      <p>Burning smell or smoke? Leave it off and call one now.</p>
    </div>
  )
}

export function DidNotWork({
  sw,
  panel,
}: {
  sw: PanelSwitch
  panel: PanelIndex
}) {
  const rcd = sw.upstream
  const main = panel.switches.find((m) => m.type === "main")
  const above = rcd ?? main
  if (!above) return null
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-1 rounded-lg font-medium text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        That didn’t work
        <RiArrowRightSLine
          aria-hidden
          className="size-5 transition-transform group-open:rotate-90"
        />
      </summary>
      <div className="flex flex-col gap-5 pt-2">
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Still no power?</h3>
          <p>
            If {sw.code} is up, look at {above.code}, {nextTo(panel, sw, above)}
            .
          </p>
        </div>
        {rcd && <ResetSteps code={rcd.code} />}
        {main && (
          <div className="flex flex-col gap-2">
            <h3 className="font-semibold">Still has power?</h3>
            <p>
              Switch off {main.code}, the main switch, {nextTo(panel, sw, main)}
              .
            </p>
          </div>
        )}
      </div>
    </details>
  )
}
