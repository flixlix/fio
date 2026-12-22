import { RiErrorWarningLine } from "@remixicon/react"

export function SafetyNote() {
  return (
    <p className="flex gap-2 text-sm text-muted-foreground">
      <RiErrorWarningLine aria-hidden className="mt-0.5 size-4 shrink-0" />
      Flipping the switch is safe. Check with a voltage tester before you touch
      any wires.
    </p>
  )
}
