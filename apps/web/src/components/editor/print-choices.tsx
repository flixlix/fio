import * as React from "react"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Label } from "@workspace/ui/components/label"
import { hasContent } from "@workspace/ui/lib/nodes"
import { cn } from "@workspace/ui/lib/utils"

import { LabelsDrawing, TableDrawing } from "./print-drawings"

export type PrintParts = { labels: boolean; table: boolean; qr: boolean }

function Box({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border transition-colors has-data-checked:border-primary/50">
      {children}
    </div>
  )
}

function Choice({
  title,
  help,
  checked,
  disabled = false,
  children,
  className,
  onChange,
}: {
  title: string
  help: string
  checked: boolean
  disabled?: boolean
  children?: React.ReactNode
  className?: string
  onChange: (checked: boolean) => void
}) {
  const id = React.useId()
  return (
    <Label
      className={cn(
        "items-start gap-3 p-4 leading-snug transition-colors has-focus-visible:bg-muted/50",
        disabled ? "opacity-50" : "cursor-pointer hover:bg-muted/50",
        className
      )}
    >
      <Checkbox
        aria-labelledby={id}
        aria-describedby={`${id}-help`}
        className="mt-px"
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => {
          onChange(next === true)
        }}
      />
      <span className="flex flex-1 flex-col gap-1">
        <span id={id}>{title}</span>
        <span
          id={`${id}-help`}
          className="font-normal text-pretty text-muted-foreground"
        >
          {help}
        </span>
      </span>
      {hasContent(children) && (
        <span
          className={cn(
            "flex w-28 shrink-0 justify-center transition-opacity duration-150 motion-reduce:transition-none",
            !checked && "opacity-40"
          )}
        >
          {children}
        </span>
      )}
    </Label>
  )
}

export function PrintChoices({
  parts,
  canShare,
  onChange,
}: {
  parts: PrintParts
  canShare: boolean
  onChange: (parts: PrintParts) => void
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Box>
        <Choice
          title="Labels"
          help="Strips to cut out and stick under your switches."
          checked={parts.labels}
          className="flex-1"
          onChange={(labels) => {
            onChange({ ...parts, labels })
          }}
        >
          <LabelsDrawing />
        </Choice>
      </Box>
      <Box>
        <Choice
          title="Table"
          help="Every switch and what it feeds, for the panel door."
          checked={parts.table}
          className="flex-1"
          onChange={(table) => {
            onChange({ ...parts, table })
          }}
        >
          <TableDrawing qr={canShare && parts.qr} />
        </Choice>
        {canShare && (
          <Choice
            title="With a QR code"
            help="Anyone who scans it can look things up, but not change them."
            checked={parts.qr}
            disabled={!parts.table}
            className="ml-11 border-t pl-0"
            onChange={(qr) => {
              onChange({ ...parts, qr })
            }}
          />
        )}
      </Box>
    </div>
  )
}
