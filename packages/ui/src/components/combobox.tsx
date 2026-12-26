import * as React from "react"
import * as ComboboxPrimitive from "@ui-sdk/react/combobox"
import { cn } from "cn"
import { RiArrowDownSLine, RiCheckLine } from "@remixicon/react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "@workspace/ui/components/input-group"

const { Combobox } = ComboboxPrimitive

function ComboboxInput({
  className,
  triggerLabel,
  ...props
}: Omit<
  React.ComponentProps<typeof ComboboxPrimitive.ComboboxInput>,
  "className"
> & {
  className?: string
  triggerLabel: string
}) {
  return (
    <InputGroup className={className}>
      <ComboboxPrimitive.ComboboxInput
        render={(inputProps) => (
          <input
            {...inputProps}
            data-slot="input-group-control"
            className="h-8 w-full min-w-0 flex-1 scroll-mb-60 bg-transparent px-2.5 py-1 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          />
        )}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        <ComboboxPrimitive.ComboboxTrigger
          aria-label={triggerLabel}
          render={(buttonProps) => (
            <InputGroupButton {...buttonProps} size="icon-xs" variant="ghost" />
          )}
        >
          <RiArrowDownSLine className="pointer-events-none size-4 text-muted-foreground" />
        </ComboboxPrimitive.ComboboxTrigger>
      </InputGroupAddon>
    </InputGroup>
  )
}

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxContent>) {
  return (
    <ComboboxPrimitive.ComboboxContent
      side={side}
      sideOffset={sideOffset}
      align={align}
      className={cn(
        "relative max-h-(--available-height) w-[calc(var(--anchor-width)+--spacing(8))] origin-(--transform-origin) overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/5 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
        className
      )}
      {...props}
    />
  )
}

function ComboboxList({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxList>) {
  return (
    <ComboboxPrimitive.ComboboxList
      className={cn(
        "no-scrollbar max-h-[min(--spacing(52),var(--available-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 [--available-height:inherit] data-empty:p-0",
        className
      )}
      {...props}
    />
  )
}

function ComboboxItem({
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof ComboboxPrimitive.ComboboxItem<string>>,
  "children"
> & { children?: React.ReactNode }) {
  return (
    <ComboboxPrimitive.ComboboxItem
      className={cn(
        "relative flex min-h-7 w-full cursor-default items-center gap-2 rounded-xl py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ComboboxItemIndicator className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
        <RiCheckLine className="size-4" />
      </ComboboxPrimitive.ComboboxItemIndicator>
    </ComboboxPrimitive.ComboboxItem>
  )
}

function ComboboxGroupLabel({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxGroupLabel>) {
  return (
    <ComboboxPrimitive.ComboboxGroupLabel
      className={cn("px-2 py-1.5 text-xs text-muted-foreground", className)}
      {...props}
    />
  )
}

function ComboboxEmpty({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxEmpty>) {
  return (
    <ComboboxPrimitive.ComboboxEmpty
      className={cn(
        "pt-3 pb-1 text-center text-sm text-muted-foreground not-data-empty:p-0",
        className
      )}
      {...props}
    />
  )
}

const { ComboboxGroup } = ComboboxPrimitive

export {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
}
