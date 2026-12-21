import { RiArrowDownSLine, RiArrowUpSLine } from "@remixicon/react"
import type { PanelIndex } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"

import { ListSection } from "@/components/list-section"
import { RowStrip } from "@/components/row-strip"
import { ItemRow } from "@/components/switch-rows"
import { switchName } from "@/lib/switch-names"

function RowStepper({
  row,
  count,
  onRow,
}: {
  row: number
  count: number
  onRow: (row: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Button
        variant="outline"
        size="icon-lg"
        className="size-11"
        aria-label="Row above"
        disabled={row <= 1}
        onClick={() => {
          onRow(row - 1)
        }}
      >
        <RiArrowUpSLine />
      </Button>
      <p aria-live="polite" className="font-medium tabular-nums">
        Row {row} of {count}
      </p>
      <Button
        variant="outline"
        size="icon-lg"
        className="size-11"
        aria-label="Row below"
        disabled={row >= count}
        onClick={() => {
          onRow(row + 1)
        }}
      >
        <RiArrowDownSLine />
      </Button>
    </div>
  )
}

export function PanelRows({
  panel,
  selectedKey,
}: {
  panel: PanelIndex
  selectedKey: string
}) {
  const selected = panel.switches.find((sw) => sw.key === selectedKey)
  const [row, setRow] = useState(selected?.row ?? 1)
  const [seen, setSeen] = useState(selectedKey)
  if (seen !== selectedKey) {
    setSeen(selectedKey)
    if (selected) setRow(selected.row)
  }
  const switches = panel.rows.find((r) => r.row === row)?.switches ?? []
  return (
    <div className="flex flex-col gap-4">
      {panel.panel.rowCount > 1 && (
        <RowStepper row={row} count={panel.panel.rowCount} onRow={setRow} />
      )}
      {switches.length === 0 ? (
        <p className="text-muted-foreground">Nothing in this row yet.</p>
      ) : (
        <>
          <RowStrip
            key={row}
            panel={panel}
            row={row}
            activeKey={selectedKey}
            interactive
          />
          <ListSection title="Left to right">
            {switches.map((sw) => (
              <ItemRow
                key={sw.id}
                itemKey={sw.key}
                code={sw.code}
                tone={sw.type}
                title={switchName(sw) || "Nothing recorded yet"}
                current={sw.key === selectedKey}
              />
            ))}
          </ListSection>
        </>
      )}
    </div>
  )
}
