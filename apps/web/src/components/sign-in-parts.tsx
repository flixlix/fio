import { RiArrowLeftLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Spinner } from "@workspace/ui/components/spinner"
import { useEffect, useRef } from "react"
import type { ReactNode } from "react"

import { STEP_IN } from "@/lib/motion"

export function TextField({
  id,
  label,
  type = "text",
  value,
  autoComplete,
  focusOnShow = false,
  onChange,
}: {
  id: string
  label: string
  type?: string
  value: string
  autoComplete: string
  focusOnShow?: boolean
  onChange: (value: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (focusOnShow) input.current?.focus()
  }, [focusOnShow])
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        ref={input}
        id={id}
        type={type}
        className="h-11"
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => {
          onChange(event.target.value)
        }}
      />
    </Field>
  )
}

export function SubmitButton({
  busy,
  children,
}: {
  busy: boolean
  children: ReactNode
}) {
  return (
    <Button
      type="submit"
      size="lg"
      className="h-11"
      disabled={busy}
      aria-busy={busy}
    >
      {busy ? (
        <>
          <Spinner />
          <span className="sr-only">{children}</span>
        </>
      ) : (
        children
      )}
    </Button>
  )
}

export function StepHeading({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight text-balance">
        {title}
      </h1>
      <p className="text-sm text-pretty text-muted-foreground">{children}</p>
    </div>
  )
}

export function EmailChip({
  email,
  onBack,
}: {
  email: string
  onBack: () => void
}) {
  return (
    <button
      type="button"
      className="flex max-w-full items-center gap-1.5 self-start rounded-full bg-muted py-1 pr-3 pl-2 text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
      onClick={onBack}
    >
      <RiArrowLeftLine aria-hidden className="size-4 shrink-0" />
      <span className="sr-only">Change email, </span>
      <span className="truncate">{email}</span>
    </button>
  )
}

export function TextButton({
  children,
  disabled = false,
  onClick,
}: {
  children: ReactNode
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="rounded-sm text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:underline disabled:text-muted-foreground"
      onClick={onClick}
    >
      {children}
    </button>
  )
}

export function LinkSent({ email }: { email: string }) {
  return (
    <div className={`${STEP_IN} flex flex-col gap-1.5`}>
      <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight">
        Check your email
      </h1>
      <p className="text-sm text-pretty text-muted-foreground">
        We sent a sign-in link to{" "}
        <span className="font-medium text-foreground">{email}</span>. Open it on
        this device.
      </p>
    </div>
  )
}
