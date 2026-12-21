import * as React from "react"
import { thingKindLabels, thingKinds } from "@workspace/core"
import type { Panel, Switch, Thing, ThingKind } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { RiMore2Line } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { breakersOf, kindIcon } from "./breaker-editor-kinds"
import { CommitInput } from "./fields"
import { RoomPicker } from "./room-picker"

type ThingProps = {
  panel: Panel
  sw: Switch
  thing: Thing
  index: number
}

export function KindToggle({
  value,
  onChange,
  size = "default",
}: {
  value: ThingKind
  onChange: (kind: ThingKind) => void
  size?: "sm" | "default"
}) {
  const selected = React.useMemo(() => [value], [value])
  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      size={size}
      deselectable={false}
      value={selected}
      onValueChange={(v) => {
        const kind = thingKinds.find((k) => k === v[0]) ?? null
        if (kind !== null) onChange(kind)
      }}
      aria-label="Kind"
    >
      {thingKinds.map((k) => {
        const Icon = kindIcon[k]
        return (
          <ToggleGroupItem
            key={k}
            value={k}
            aria-label={thingKindLabels[k]}
            title={thingKindLabels[k]}
          >
            <Icon />
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}

function MoveToBreaker({ panel, sw, thing }: Omit<ThingProps, "index">) {
  const { run } = useEditor()
  const others = breakersOf(panel).filter((m) => m.id !== sw.id)
  if (others.length === 0) return null
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Move to breaker</DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="max-h-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Breakers</DropdownMenuLabel>
          {others.map((m) => (
            <DropdownMenuItem
              key={m.id}
              onSelect={() => {
                run(
                  {
                    type: "thing.move",
                    panelId: panel.id,
                    thingId: thing.id,
                    toSwitchId: m.id,
                    index: m.things.length,
                  },
                  { undoLabel: `Moved ${thing.name} to ${m.code}` }
                )
              }}
            >
              <span className="w-9 font-semibold tabular-nums">{m.code}</span>
              <span className="truncate text-muted-foreground">{m.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

function ThingMenu({ panel, sw, thing, index }: ThingProps) {
  const { run } = useEditor()
  const moveTo = (at: number) => {
    run({
      type: "thing.move",
      panelId: panel.id,
      thingId: thing.id,
      toSwitchId: sw.id,
      index: at,
    })
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={(props) => (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`More for ${thing.name}`}
            {...props}
          >
            <RiMore2Line />
          </Button>
        )}
      />
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuItem
            disabled={index === 0}
            onSelect={() => {
              moveTo(index - 1)
            }}
          >
            Move up
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={index === sw.things.length - 1}
            onSelect={() => {
              moveTo(index + 1)
            }}
          >
            Move down
          </DropdownMenuItem>
          <MoveToBreaker panel={panel} sw={sw} thing={thing} />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              run(
                {
                  type: "thing.remove",
                  panelId: panel.id,
                  switchId: sw.id,
                  thingId: thing.id,
                },
                { undoLabel: `Removed ${thing.name}` }
              )
            }}
          >
            Remove
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ThingRow(props: ThingProps) {
  const { panel, sw, thing } = props
  const { run } = useEditor()
  const update = (patch: Partial<Thing>, merge = "") => {
    run(
      {
        type: "thing.update",
        panelId: panel.id,
        switchId: sw.id,
        thingId: thing.id,
        patch,
      },
      merge === "" ? {} : { merge: `${merge}:${thing.id}` }
    )
  }
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-2 sm:grid-cols-[auto_minmax(0,1fr)_11rem_auto]">
      <KindToggle
        size="sm"
        value={thing.kind}
        onChange={(kind) => {
          update({ kind })
        }}
      />
      <CommitInput
        aria-label="Name"
        value={thing.name}
        onCommit={(name) => {
          update({ name }, "name")
        }}
      />
      <div className="col-span-2 col-start-2 row-start-2 sm:col-span-1 sm:col-start-auto sm:row-start-auto">
        <RoomPicker
          size="sm"
          value={thing.roomId}
          onChange={(roomId) => {
            update({ roomId })
          }}
        />
      </div>
      <ThingMenu {...props} />
    </div>
  )
}
