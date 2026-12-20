import { Progress } from "@workspace/ui/components/progress"
import { cn } from "@workspace/ui/lib/utils"
import { RiCheckLine } from "@remixicon/react"

import { stepInfo, steps } from "@/components/editor/setup-wizard-steps"
import type { Step } from "@/components/editor/setup-wizard-steps"

const PERCENT = 100

function StepButton({
  step,
  index,
  current,
  onGo,
}: {
  step: Step
  index: number
  current: number
  onGo: (step: Step) => void
}) {
  const active = index === current
  return (
    <button
      type="button"
      onClick={() => {
        onGo(step)
      }}
      {...(active ? { "aria-current": "step" as const } : {})}
      className={cn(
        "flex w-full items-center gap-2 rounded-2xl px-2 py-1.5 text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30",
        active && "bg-muted font-medium text-foreground"
      )}
    >
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] tabular-nums",
          index < current &&
            "border-primary bg-primary text-primary-foreground",
          active && "border-primary text-primary"
        )}
      >
        {index < current ? <RiCheckLine className="size-3" /> : index + 1}
      </span>
      {stepInfo[step].short}
    </button>
  )
}

export function StepNav({
  step,
  onGo,
}: {
  step: Step
  onGo: (step: Step) => void
}) {
  const index = steps.indexOf(step)
  return (
    <nav aria-label="Setup steps" className="flex flex-col gap-2">
      <ol className="hidden gap-1 md:flex">
        {steps.map((s, i) => (
          <li key={s} className="flex-1">
            <StepButton step={s} index={i} current={index} onGo={onGo} />
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-3 md:hidden">
        <span className="text-xs whitespace-nowrap text-muted-foreground">
          Step {index + 1} of {steps.length} · {stepInfo[step].short}
        </span>
        <Progress
          value={((index + 1) / steps.length) * PERCENT}
          aria-label="Setup progress"
          className="flex-1"
        />
      </div>
    </nav>
  )
}
