import { Link, createFileRoute } from "@tanstack/react-router"
import { positionSentence } from "@workspace/core"
import type { PanelIndex } from "@workspace/core"

import { BurningSmell } from "@/components/answer-help"
import { Electrician } from "@/components/electrician"
import { BackLabel } from "@/components/back-link"
import { BACK_LINK } from "@/components/list-row"
import { ListSection } from "@/components/list-section"
import { ItemRow } from "@/components/switch-rows"
import { useSite } from "@/lib/site-context"
import { switchName } from "@/lib/switch-names"

export const Route = createFileRoute("/s/$siteId/out")({
  component: PowerOut,
})

function WideSwitches({ panel }: { panel: PanelIndex }) {
  const { index } = useSite()
  const wide = panel.switches.filter(
    (sw) => sw.type === "rcd" || sw.type === "main"
  )
  if (wide.length === 0) return null
  const room = index.roomById.get(panel.panel.roomId ?? "")
  const place = room ? `${panel.panel.name}, ${room.name}` : panel.panel.name
  return (
    <ListSection title={place}>
      {wide.map((sw) => (
        <ItemRow
          key={sw.id}
          itemKey={sw.key}
          code={sw.code}
          tone={sw.type}
          title={switchName(sw)}
          detail={positionSentence(panel, sw, 1).slice(0, -1)}
        />
      ))}
    </ListSection>
  )
}

function PowerOut() {
  const { index, params } = useSite()
  const hasRcd = index.panels.some((panel) =>
    panel.switches.some((sw) => sw.type === "rcd")
  )
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 pt-4 lg:px-8 lg:pt-10">
      <div className="flex flex-col gap-2">
        <Link to="/s/$siteId" params={params} className={BACK_LINK}>
          <BackLabel>Find</BackLabel>
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
          The power is out
        </h1>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
          Is one of these down? Tap it for the steps.
        </h2>
        {hasRcd && <p>The RCD is the one with the test button.</p>}
        {index.panels.map((panel) => (
          <WideSwitches key={panel.panel.id} panel={panel} />
        ))}
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Is a narrow one down?</h2>
        <p>
          Unplug what you used last and push it all the way up. If it drops
          again, leave it off and call an electrician.
        </p>
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Are they all up?</h2>
        <p>
          Look outside. If the street is dark too, wait or call your power
          company.
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <BurningSmell />
        <Electrician />
      </section>
    </div>
  )
}
