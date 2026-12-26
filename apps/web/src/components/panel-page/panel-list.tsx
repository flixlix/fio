import { mapsThings, panelGroups, shortThingName } from "@workspace/core"
import type { PanelIndex, PanelSwitch, SwitchGroup } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"

import { ItemLink } from "@/components/item-link"
import { useSite } from "@/lib/site-context"
import { switchName, tileWords } from "@/lib/switch-names"

const ROW = cn(
  "grid w-full grid-cols-[3.5rem_minmax(0,1fr)_auto] gap-x-4 px-2 py-2.5 text-left outline-none hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50 xl:grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,2fr)_5rem]",
  "aria-[current=true]:bg-primary/5 aria-[current=true]:[&>:first-child]:text-primary"
)

function thingsText(sw: PanelSwitch, where: string) {
  const things = sw.things.map((thing) =>
    thing.room === "" || thing.room === where
      ? shortThingName(thing.name, thing.room)
      : `${shortThingName(thing.name, thing.room)}, ${thing.room}`
  )
  if (sw.feeds.length > 0) {
    const plural = sw.feeds.length === 1 ? "switch" : "switches"
    things.push(`Feeds ${sw.feeds.length} ${plural}`)
  }
  if (things.length > 0) return things.join(" · ")
  return mapsThings(sw) ? "Nothing written down yet" : ""
}

function SwitchRow({ sw, current }: { sw: PanelSwitch; current: boolean }) {
  const { where } = tileWords(sw)
  return (
    <li>
      <ItemLink itemKey={sw.key} aria-current={current} className={ROW}>
        <span className="font-semibold tabular-nums">{sw.code}</span>
        <span className="font-medium">{where || switchName(sw)}</span>
        <span className="col-start-2 row-start-2 text-muted-foreground xl:col-start-auto xl:row-start-auto">
          {thingsText(sw, where)}
        </span>
        <span className="col-start-3 row-start-1 text-right text-muted-foreground xl:col-start-auto xl:row-start-auto">
          {sw.rating}
        </span>
      </ItemLink>
    </li>
  )
}

function Group({
  group: { feeder, switches },
  selectedKey,
}: {
  group: SwitchGroup
  selectedKey: string
}) {
  return (
    <section className="flex flex-col">
      {feeder && (
        <h3 className="px-2 pb-2 font-semibold">
          Goes off with {feeder.code}{" "}
          <span className="font-normal text-muted-foreground">
            {switchName(feeder)}
          </span>
        </h3>
      )}
      <ul className="flex flex-col divide-y border-y text-sm">
        {switches.map((sw) => (
          <SwitchRow key={sw.id} sw={sw} current={sw.key === selectedKey} />
        ))}
      </ul>
    </section>
  )
}

export function PanelList({
  panel,
  selectedKey,
}: {
  panel: PanelIndex
  selectedKey: string
}) {
  const { index } = useSite()
  const groups = useMemo(() => panelGroups(index, panel), [index, panel])
  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => (
        <Group
          key={group.feeder?.id ?? ""}
          group={group}
          selectedKey={selectedKey}
        />
      ))}
    </div>
  )
}
