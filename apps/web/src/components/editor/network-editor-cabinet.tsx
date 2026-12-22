import * as React from "react"
import { limits, roomIndex } from "@workspace/core"
import type { Cabinet } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { useEditor } from "@/lib/editor"
import { Stepper } from "./fields"
import { PortCard } from "./network-editor-port-card"
import { PortGrid } from "./network-editor-ports"

const portPresets = Object.values({
  small: 12,
  medium: 16,
  large: 24,
  full: 48,
})

export function PortCountField({ cabinet }: { cabinet: Cabinet }) {
  const { run } = useEditor()
  const setCount = (portCount: number, merge: boolean) => {
    run(
      { type: "cabinet.update", cabinetId: cabinet.id, patch: { portCount } },
      merge ? { merge: `ports:${cabinet.id}` } : {}
    )
  }
  return (
    <Field orientation="horizontal" className="flex-wrap">
      <FieldLabel>Patch ports</FieldLabel>
      <Stepper
        label="Ports"
        value={cabinet.portCount}
        min={0}
        max={limits.ports}
        onChange={(portCount) => {
          setCount(portCount, true)
        }}
      />
      <div className="flex gap-1">
        {portPresets.map((n) => (
          <Button
            key={n}
            size="xs"
            variant={cabinet.portCount === n ? "default" : "secondary"}
            onClick={() => {
              setCount(n, false)
            }}
          >
            {n}
          </Button>
        ))}
      </div>
    </Field>
  )
}

export function CabinetPorts({
  cabinet,
  initialPort,
}: {
  cabinet: Cabinet
  initialPort: number | null
}) {
  const { site } = useEditor()
  const [selected, setSelected] = React.useState(initialPort)
  const rooms = roomIndex(site)
  const portByN = new Map(cabinet.ports.map((p) => [p.n, p]))
  const current =
    selected !== null && selected <= cabinet.portCount ? selected : null
  return (
    <>
      <PortGrid
        cabinet={cabinet}
        portByN={portByN}
        rooms={rooms}
        current={current}
        onSelect={setSelected}
      />
      {current === null ? (
        <p className="text-sm text-muted-foreground">
          Tap a port to say where it leads, or fill several at once below.
        </p>
      ) : (
        <PortCard
          key={`${cabinet.id}-${current}`}
          cabinet={cabinet}
          n={current}
          port={portByN.get(current) ?? null}
          onNavigate={setSelected}
        />
      )}
    </>
  )
}
