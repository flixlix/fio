import * as React from "react"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Label } from "@workspace/ui/components/label"
import { cn } from "@workspace/ui/lib/utils"

import {
  LabelsDrawing,
  TableDrawing,
  TableWithCodeDrawing,
} from "./print-drawings"

export type PrintParts = { labels: boolean; table: boolean; qr: boolean }

function Box({
  used,
  drawing: Drawing,
  children,
}: {
  used: boolean
  drawing: React.ComponentType
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "relative flex items-center gap-4 rounded-2xl border p-4 transition-[border-color,scale] duration-150 ease-out active:scale-[0.99] motion-reduce:active:scale-100",
        used ? "border-primary/50" : "hover:border-foreground/20"
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-4 self-start">
        {children}
      </div>
      <div
        className={cn(
          "pointer-events-none transition-opacity duration-150 ease-out",
          !used && "opacity-40"
        )}
      >
        <Drawing />
      </div>
    </div>
  )
}

function Choice({
  title,
  help,
  checked,
  disabled = false,
  className,
  onChange,
}: {
  title: string
  help: string
  checked: boolean
  disabled?: boolean
  className: string
  onChange: (checked: boolean) => void
}) {
  const id = React.useId()
  return (
    <Label
      className={cn(
        "items-start gap-3 leading-snug",
        disabled ? "opacity-50" : "cursor-pointer",
        className
      )}
    >
      <Checkbox
        aria-labelledby={id}
        aria-describedby={`${id}-help`}
        className="z-10 mt-px"
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => {
          onChange(next === true)
        }}
      />
      <span className="relative z-10 flex flex-1 flex-col gap-1">
        <span id={id}>{title}</span>
        <span
          id={`${id}-help`}
          className="font-normal text-pretty text-muted-foreground"
        >
          {help}
        </span>
      </span>
    </Label>
  )
}

const wholeBox = "after:absolute after:inset-0 after:rounded-2xl"

export function PrintChoices({
  parts,
  canShare,
  onChange,
}: {
  parts: PrintParts
  canShare: boolean
  onChange: (parts: PrintParts) => void
}) {
  const withCode = canShare && parts.qr
  return (
    <div className="@container">
      <div className="grid gap-3 @3xl:grid-cols-2">
        <Box used={parts.labels} drawing={LabelsDrawing}>
          <Choice
            title="Labels"
            help="Strips to cut out and stick under your switches."
            checked={parts.labels}
            className={wholeBox}
            onChange={(labels) => {
              onChange({ ...parts, labels })
            }}
          />
        </Box>
        <Box
          used={parts.table}
          drawing={withCode ? TableWithCodeDrawing : TableDrawing}
        >
          <Choice
            title="Table"
            help="Every switch and what it feeds, for the panel door."
            checked={parts.table}
            className={wholeBox}
            onChange={(table) => {
              onChange({ ...parts, table })
            }}
          />
          {canShare && (
            <Choice
              title="With a QR code"
              help="Scan it to look things up."
              checked={parts.qr}
              disabled={!parts.table}
              className="relative z-10 -m-2 ml-5 rounded-lg p-2 transition-colors not-has-disabled:hover:bg-muted/50"
              onChange={(qr) => {
                onChange({ ...parts, qr })
              }}
            />
          )}
        </Box>
      </div>
    </div>
  )
}
