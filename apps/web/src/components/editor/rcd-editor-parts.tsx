import * as React from "react"
import { addSwitchesOp, findSwitchByCode } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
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
import { readCodes } from "./panel-editor-hooks"

export type RcdContext = {
  panel: Panel
  rcds: Switch[]
  assignable: Switch[]
  activeRcd: Switch | null
  tones: Map<string, string>
}

function rangeLabel(mods: Switch[]) {
  if (mods.length === 0) return "nothing yet"
  return mods.map((m) => m.code).join(", ")
}

export function NoRcds({ panel }: { panel: Panel }) {
  const { run } = useEditor()
  const addRcds = (text: string) => {
    const codes = readCodes(text)
    if (codes === null) return false
    const { op } = addSwitchesOp(panel, codes, { row: 1, type: "rcd" })
    return op ? run(op) : false
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>No RCDs on {panel.name}</CardTitle>
        <CardDescription>
          RCDs (residual current devices, “FI” in German panels) are the wider
          switches with a test button. Add them here, or skip this step if your
          panel uses RCBOs or has none.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <QuickAdd
          label="Add RCDs"
          placeholder="e.g. FI1 FI2"
          onSubmit={addRcds}
        />
      </CardContent>
    </Card>
  )
}

export function RcdPicker({
  rcds,
  assignable,
  activeRcd,
  tones,
  onPick,
}: RcdContext & { onPick: (id: string) => void }) {
  const activeId = activeRcd?.id ?? null
  const value = React.useMemo(
    () => (activeId === null ? [] : [activeId]),
    [activeId]
  )
  return (
    <Field>
      <FieldLabel>Choose an RCD, then tap the breakers behind it</FieldLabel>
      <ToggleGroup
        variant="outline"
        deselectable={false}
        value={value}
        onValueChange={(v) => {
          const [picked = ""] = v
          if (picked !== "") onPick(picked)
        }}
        aria-label="RCD"
        className="flex-wrap"
      >
        {rcds.map((r) => (
          <ToggleGroupItem key={r.id} value={r.id} size="lg" className="gap-2">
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
  )
}

export function RangeAssign({ panel, activeRcd }: RcdContext) {
  const { run } = useEditor()
  const assignRange = (text: string) => {
    if (!activeRcd) return false
    const codes = readCodes(text)
    if (codes === null) return false
    const found = codes
      .map((c) => findSwitchByCode(panel, c))
      .filter((m): m is Switch => Boolean(m))
    const missing = codes.filter((c) => !findSwitchByCode(panel, c))
    if (missing.length > 0) {
      toast.warning(`Not on the panel: ${missing.join(", ")}`)
    }
    if (found.length === 0) return false
    return run({
      type: "rcd.assign",
      panelId: panel.id,
      rcdId: activeRcd.id,
      switchIds: found.map((m) => m.id),
    })
  }
  return (
    <Field>
      <FieldLabel htmlFor="rcd-range">
        Or type a range for {activeRcd?.code}
      </FieldLabel>
      <QuickAdd
        id="rcd-range"
        label={`Breakers behind ${activeRcd?.code ?? ""}`}
        placeholder="e.g. F1-F7"
        buttonLabel="Assign"
        onSubmit={assignRange}
      />
    </Field>
  )
}

export function RcdSummary({ rcds, assignable, tones }: RcdContext) {
  return (
    <div className="flex flex-col gap-2">
      {rcds.map((r) => (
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
            {rangeLabel(assignable.filter((m) => m.rcdId === r.id))}
          </span>
        </p>
      ))}
    </div>
  )
}

export function UnprotectedAlert({ panel, activeRcd }: RcdContext) {
  const { run } = useEditor()
  const unprotected = panel.switches.filter(
    (m) => m.type === "breaker" && m.rcdId === null
  )
  if (unprotected.length === 0) return null
  return (
    <Alert>
      <AlertTitle>
        {unprotected.length} breaker
        {unprotected.length === 1 ? " is" : "s are"} not behind an RCD
      </AlertTitle>
      <AlertDescription>
        {rangeLabel(unprotected)}. That&apos;s normal for some breakers like
        heating or smoke detectors.
        {activeRcd && (
          <Button
            size="sm"
            variant="outline"
            className="mt-2 flex w-fit"
            onClick={() => {
              run(
                {
                  type: "rcd.assign",
                  panelId: panel.id,
                  rcdId: activeRcd.id,
                  switchIds: unprotected.map((m) => m.id),
                },
                {
                  undoLabel: `Put ${unprotected.length} breakers behind ${activeRcd.code}`,
                }
              )
            }}
          >
            Put them all behind {activeRcd.code}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
