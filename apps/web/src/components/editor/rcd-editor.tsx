import * as React from "react"
import {
  addModulesOp,
  expandCodes,
  findModuleByCode,
  type Module,
} from "@workspace/core"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"

import { useEditor } from "@/lib/editor"
import { QuickAdd } from "./fields"
import {
  PanelBoard,
  moveTileFocus,
  moveTileFocusRow,
  rcdToneMap,
} from "./panel-board"
import { PanelSwitcher, usePanel } from "./panel-editor"

function rangeLabel(mods: Module[]) {
  if (!mods.length) return "nothing yet"
  return mods.map((m) => m.code).join(", ")
}

export function RcdEditor({
  panelId,
  onPanelChange,
}: {
  panelId?: string
  onPanelChange: (id: string) => void
}) {
  const { run } = useEditor()
  const panel = usePanel(panelId)
  const rcds = panel?.modules.filter((m) => m.type === "rcd") ?? []
  const [active, setActive] = React.useState<string | null>(null)
  const activeId = rcds.some((r) => r.id === active)
    ? active
    : (rcds[0]?.id ?? null)
  const tones = panel ? rcdToneMap(panel) : new Map<string, string>()

  if (!panel) return <PanelSwitcher panel={null} onChange={onPanelChange} />

  const assignable = panel.modules.filter(
    (m) => m.type === "breaker" || m.type === "other"
  )
  const unprotected = panel.modules.filter(
    (m) => m.type === "breaker" && !m.rcdId
  )
  const activeRcd = rcds.find((r) => r.id === activeId) ?? null

  const toggle = (m: Module) => {
    if (!activeId || (m.type !== "breaker" && m.type !== "other")) return
    run({
      type: "rcd.assign",
      panelId: panel.id,
      rcdId: m.rcdId === activeId ? null : activeId,
      moduleIds: [m.id],
    })
  }

  const assignRange = (text: string) => {
    if (!activeId) return false
    let codes: string[]
    try {
      codes = expandCodes(text)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't read that")
      return false
    }
    const found = codes
      .map((c) => findModuleByCode(panel, c))
      .filter((m): m is Module => !!m)
    const missing = codes.filter((c) => !findModuleByCode(panel, c))
    if (missing.length) toast.warning(`Not on the panel: ${missing.join(", ")}`)
    if (!found.length) return false
    return run({
      type: "rcd.assign",
      panelId: panel.id,
      rcdId: activeId,
      moduleIds: found.map((m) => m.id),
    })
  }

  if (!rcds.length)
    return (
      <div className="flex flex-col gap-4">
        <PanelSwitcher
          panel={panel}
          onChange={onPanelChange}
          allowAdd={false}
        />
        <Card>
          <CardHeader>
            <CardTitle>No RCDs on {panel.name}</CardTitle>
            <CardDescription>
              RCDs (residual current devices, “FI” in German panels) are the
              wider switches with a test button. Add them here, or skip this
              step if your panel uses RCBOs or has none.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <QuickAdd
              label="Add RCDs"
              placeholder="e.g. FI1 FI2"
              onSubmit={(text) => {
                try {
                  const { op } = addModulesOp(panel, expandCodes(text), {
                    row: 1,
                    type: "rcd",
                  })
                  return op ? run(op) : false
                } catch (e) {
                  toast.error(
                    e instanceof Error ? e.message : "Couldn't read that"
                  )
                  return false
                }
              }}
            />
          </CardContent>
        </Card>
      </div>
    )

  return (
    <div className="flex flex-col gap-4">
      <PanelSwitcher panel={panel} onChange={onPanelChange} allowAdd={false} />
      <Field>
        <FieldLabel>Choose an RCD, then tap the breakers behind it</FieldLabel>
        <ToggleGroup
          variant="outline"
          deselectable={false}
          value={activeId ? [activeId] : []}
          onValueChange={(v) => v[0] && setActive(v[0])}
          aria-label="RCD"
          className="flex-wrap"
        >
          {rcds.map((r) => (
            <ToggleGroupItem
              key={r.id}
              value={r.id}
              size="lg"
              className="gap-2"
            >
              <span
                aria-hidden
                className={cn("size-3 rounded-full", tones.get(r.id))}
              />
              {r.code}
              <Badge variant="secondary">
                {assignable.filter((m) => m.rcdId === r.id).length}
              </Badge>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <PanelBoard
        panel={panel}
        ariaLabel={`${panel.name}, tap to assign to ${activeRcd?.code ?? "an RCD"}`}
        onActivate={toggle}
        onTileKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault()
            moveTileFocus(e.currentTarget, e.key === "ArrowLeft" ? -1 : 1)
          } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault()
            moveTileFocusRow(e.currentTarget, e.key === "ArrowUp" ? -1 : 1)
          }
        }}
        selectedId={null}
        dimmed={(m) =>
          m.type === "main" || (m.type === "rcd" && m.id !== activeId)
        }
        tileBadge={(m) => {
          const id = m.type === "rcd" ? m.id : m.rcdId
          if (!id) return null
          const rcd = panel.modules.find((x) => x.id === id)
          return (
            <span
              className={cn(
                "rounded-md px-1 text-[10px] leading-4 font-semibold",
                tones.get(id),
                m.type !== "rcd" && id !== activeId && "opacity-60"
              )}
            >
              {rcd?.code}
            </span>
          )
        }}
      />

      <Field>
        <FieldLabel htmlFor="rcd-range">
          Or type a range for {activeRcd?.code}
        </FieldLabel>
        <QuickAdd
          id="rcd-range"
          label={`Breakers behind ${activeRcd?.code}`}
          placeholder="e.g. F1-F7"
          buttonLabel="Assign"
          onSubmit={assignRange}
        />
      </Field>

      <div className="flex flex-col gap-2">
        {rcds.map((r) => {
          const under = assignable.filter((m) => m.rcdId === r.id)
          return (
            <p key={r.id} className="flex items-start gap-2 text-sm">
              <span
                aria-hidden
                className={cn(
                  "mt-1.5 size-2.5 shrink-0 rounded-full",
                  tones.get(r.id)
                )}
              />
              <span>
                <span className="font-medium">{r.code}</span> protects{" "}
                {rangeLabel(under)}
              </span>
            </p>
          )
        })}
      </div>

      {unprotected.length > 0 && (
        <Alert>
          <AlertTitle>
            {unprotected.length} breaker
            {unprotected.length === 1 ? " is" : "s are"} not behind an RCD
          </AlertTitle>
          <AlertDescription>
            {rangeLabel(unprotected)}. That's normal for some circuits like
            heating or smoke detectors.
            {activeRcd && (
              <Button
                size="sm"
                variant="outline"
                className="mt-2 flex w-fit"
                onClick={() =>
                  run(
                    {
                      type: "rcd.assign",
                      panelId: panel.id,
                      rcdId: activeRcd.id,
                      moduleIds: unprotected.map((m) => m.id),
                    },
                    {
                      undoLabel: `Put ${unprotected.length} breakers behind ${activeRcd.code}`,
                    }
                  )
                }
              >
                Put them all behind {activeRcd.code}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
