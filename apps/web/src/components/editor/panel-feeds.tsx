import * as React from "react"
import type { Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { RiCloseLine } from "@remixicon/react"

import { FeedPicker } from "./feed-picker"
import { useSwitches } from "./use-feeding"
import type { Feeding, PickMode } from "./use-feeding"

type SectionProps = {
  sw: Switch
  feeding: Feeding
  onSelect: (id: string) => void
  canDrop: boolean
}

function Slot({
  mode,
  title,
  sw,
  feeding,
  canDrop,
  buttonLabel,
  onPress,
  children,
}: {
  mode: PickMode
  title: string
  sw: Switch
  feeding: Feeding
  canDrop: boolean
  buttonLabel: string
  onPress: () => void
  children: React.ReactNode
}) {
  const button = React.useRef<HTMLButtonElement>(null)
  const armed = feeding.mode === mode
  return (
    <section
      data-feed-slot={mode}
      aria-label={title}
      className={cn(
        "-mx-2 flex flex-col rounded-2xl border border-transparent px-2 py-1.5",
        armed && "border-primary",
        canDrop && "border-dashed border-primary"
      )}
    >
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <Button
          ref={button}
          size="sm"
          variant={armed && mode === "feeds" ? "default" : "ghost"}
          onClick={onPress}
        >
          {buttonLabel}
        </Button>
      </div>
      {armed && <FeedPicker sw={sw} feeding={feeding} button={button} />}
      {children}
    </section>
  )
}

function Connected({
  sw,
  onSelect,
  removeLabel,
  onRemove,
}: {
  sw: Switch
  onSelect: (id: string) => void
  removeLabel: string
  onRemove: () => void
}) {
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md text-left text-sm outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => {
          onSelect(sw.id)
        }}
      >
        <span className="font-semibold tabular-nums">{sw.code}</span>
        <span className="truncate text-muted-foreground">{sw.label}</span>
      </button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={removeLabel}
        onClick={onRemove}
      >
        <RiCloseLine />
      </Button>
    </li>
  )
}

function Nothing() {
  return <p className="text-sm text-muted-foreground">Nothing</p>
}

function FedBy({ sw, feeding, onSelect, canDrop }: SectionProps) {
  const feeder = useSwitches().find((other) => other.id === sw.rcdId)
  const armed = feeding.mode === "by"
  const chooseLabel = feeder ? "Change" : "Choose"
  return (
    <Slot
      mode="by"
      title="Fed by"
      sw={sw}
      feeding={feeding}
      canDrop={canDrop}
      buttonLabel={armed ? "Cancel" : chooseLabel}
      onPress={() => {
        feeding.setMode(armed ? null : "by")
      }}
    >
      {!armed && !feeder && <Nothing />}
      {!armed && feeder && (
        <ul>
          <Connected
            sw={feeder}
            onSelect={onSelect}
            removeLabel={`${sw.code} is not fed by ${feeder.code}`}
            onRemove={() => {
              feeding.feed(null, [sw.id])
            }}
          />
        </ul>
      )}
    </Slot>
  )
}

function Feeds({ sw, feeding, onSelect, canDrop }: SectionProps) {
  const fed = useSwitches().filter((other) => other.rcdId === sw.id)
  const armed = feeding.mode === "feeds"
  return (
    <Slot
      mode="feeds"
      title="Feeds"
      sw={sw}
      feeding={feeding}
      canDrop={canDrop}
      buttonLabel={armed ? "Done" : "+ Add"}
      onPress={() => {
        feeding.setMode(armed ? null : "feeds")
      }}
    >
      {!armed && fed.length === 0 && <Nothing />}
      {fed.length > 0 && (
        <ul className="max-h-64 overflow-y-auto">
          {fed.map((other) => (
            <Connected
              key={other.id}
              sw={other}
              onSelect={onSelect}
              removeLabel={`${sw.code} doesn't feed ${other.code}`}
              onRemove={() => {
                feeding.feed(sw.rcdId, [other.id])
              }}
            />
          ))}
        </ul>
      )}
    </Slot>
  )
}

export function FeedSections(props: SectionProps) {
  return (
    <div className="flex flex-col gap-2">
      <FedBy {...props} />
      <Feeds {...props} />
    </div>
  )
}
