import { moveThingOps, removeThingOps } from "@workspace/core"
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
import { RiMore2Line } from "@remixicon/react"
import { useEditor } from "@/lib/editor"
import { useMediaQuery } from "@/lib/hooks"
import { breakersOf } from "./breaker-editor-kinds"
import type { ThingProps } from "./breaker-editor-thing"

function MoveToBreaker({ panel, sw, thing }: Omit<ThingProps, "index">) {
  const { run } = useEditor()
  const isWide = useMediaQuery("(min-width: 640px)")
  const others = breakersOf(panel).filter((m) => m.id !== sw.id)
  if (others.length === 0) return null
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Move to breaker</DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        side={isWide ? "inline-end" : "bottom"}
        className="max-h-72 max-w-[calc(100vw-2rem)]"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Breakers</DropdownMenuLabel>
          {others.map((m) => (
            <DropdownMenuItem
              key={m.id}
              onSelect={() => {
                run(moveThingOps({ panelId: panel.id, sw, thing }, m), {
                  undoLabel: `Moved ${thing.name} to ${m.code}`,
                })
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

export function ThingMenu({ panel, sw, thing, index }: ThingProps) {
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
              run(removeThingOps({ panelId: panel.id, sw, thing }), {
                undoLabel: `Removed ${thing.name}`,
              })
            }}
          >
            Remove
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
