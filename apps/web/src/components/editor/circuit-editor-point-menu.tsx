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
import { circuitsOf } from "./circuit-editor-kinds"
import type { PointProps } from "./circuit-editor-point"

function MoveToBreaker({ panel, module, point }: Omit<PointProps, "index">) {
  const { run } = useEditor()
  const others = circuitsOf(panel).filter((m) => m.id !== module.id)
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
                    type: "point.move",
                    panelId: panel.id,
                    pointId: point.id,
                    toModuleId: m.id,
                    index: m.points.length,
                  },
                  { undoLabel: `Moved ${point.name} to ${m.code}` }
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

export function PointMenu({ panel, module, point, index }: PointProps) {
  const { run } = useEditor()
  const moveTo = (at: number) => {
    run({
      type: "point.move",
      panelId: panel.id,
      pointId: point.id,
      toModuleId: module.id,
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
            aria-label={`More for ${point.name}`}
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
            disabled={index === module.points.length - 1}
            onSelect={() => {
              moveTo(index + 1)
            }}
          >
            Move down
          </DropdownMenuItem>
          <MoveToBreaker panel={panel} module={module} point={point} />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              run(
                {
                  type: "point.remove",
                  panelId: panel.id,
                  moduleId: module.id,
                  pointId: point.id,
                },
                { undoLabel: `Removed ${point.name}` }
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
