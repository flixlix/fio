import * as React from "react"
import type { PanelIndex, PanelSwitch, Switch } from "@workspace/core"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"

import { useMediaQuery } from "@/lib/hooks"
import { matchWords } from "@/lib/match-words"
import { useSite } from "@/lib/site-context"
import { switchName } from "@/lib/switch-names"
import { useSwitches } from "./use-feeding"
import type { Feeding } from "./use-feeding"

type PickerProps = {
  sw: Switch
  feeding: Feeding
  button: React.RefObject<HTMLButtonElement | null>
}

function Option({ sw }: { sw: PanelSwitch }) {
  const name = switchName(sw)
  return (
    <ComboboxItem
      value={sw.id}
      label={`${sw.code} ${name}`}
      keywords={sw.things.flatMap((thing) => [thing.name, thing.room])}
    >
      <span className="font-semibold tabular-nums">{sw.code}</span>
      <span className="truncate text-muted-foreground">{name}</span>
    </ComboboxItem>
  )
}

function PanelOptions({ panel, sw }: { panel: PanelIndex; sw: Switch }) {
  const { index } = useSite()
  return (
    <ComboboxGroup>
      {index.panels.length > 1 && (
        <ComboboxGroupLabel>{panel.panel.name}</ComboboxGroupLabel>
      )}
      {panel.switches
        .filter((other) => other.id !== sw.id)
        .map((other) => (
          <Option key={other.id} sw={other} />
        ))}
    </ComboboxGroup>
  )
}

function useFocus(button: PickerProps["button"]) {
  const input = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    const opener = button.current
    input.current?.focus({ preventScroll: true })
    input.current?.scrollIntoView({ block: "nearest" })
    return () => {
      if (document.activeElement === document.body) {
        opener?.focus({ preventScroll: true })
      }
    }
  }, [button])
  return input
}

function Search({
  sw,
  button,
  label,
  placeholder,
}: Omit<PickerProps, "feeding"> & { label: string; placeholder: string }) {
  const { index } = useSite()
  return (
    <>
      <ComboboxInput
        ref={useFocus(button)}
        aria-label={label}
        placeholder={placeholder}
        triggerLabel="Show all switches"
        className="my-1"
      />
      <ComboboxContent>
        <ComboboxEmpty>No switch found.</ComboboxEmpty>
        <ComboboxList>
          {index.panels.map((panel) => (
            <PanelOptions key={panel.panel.id} panel={panel} sw={sw} />
          ))}
        </ComboboxList>
      </ComboboxContent>
    </>
  )
}

function FeederPicker({ sw, feeding, button }: PickerProps) {
  return (
    <Combobox
      defaultOpen
      defaultQuery=""
      autoHighlight
      filter={matchWords}
      value={sw.rcdId}
      onValueChange={(id) => {
        if (id !== null) feeding.pick([id])
      }}
      onOpenChange={(_open, { reason }) => {
        if (reason === "item-press") feeding.setMode(null)
      }}
    >
      <Search
        sw={sw}
        button={button}
        label={`What feeds ${sw.code}`}
        placeholder="Search, or click it on the panel"
      />
    </Combobox>
  )
}

function FedPicker({ sw, feeding, button }: PickerProps) {
  const switches = useSwitches()
  const ids = React.useMemo(
    () => switches.filter((other) => other.rcdId === sw.id).map(({ id }) => id),
    [switches, sw.id]
  )
  return (
    <Combobox<string, true>
      multiple
      defaultOpen
      autoHighlight
      filter={matchWords}
      value={ids}
      onValueChange={(next, { reason }) => {
        if (reason === "remove-press") return
        const added = next.filter((id) => !ids.includes(id))
        const removed = ids.filter((id) => !next.includes(id))
        feeding.pick([...added, ...removed])
      }}
    >
      <Search
        sw={sw}
        button={button}
        label={`What ${sw.code} feeds`}
        placeholder="Search, or click them on the panel"
      />
    </Combobox>
  )
}

export function FeedPicker(props: PickerProps) {
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  if (!isDesktop) return null
  return props.feeding.mode === "by" ? (
    <FeederPicker {...props} />
  ) : (
    <FedPicker {...props} />
  )
}
