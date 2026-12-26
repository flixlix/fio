import { Button } from "@workspace/ui/components/button"
import { RiArrowLeftLine, RiArrowRightLine } from "@remixicon/react"

import { SetupInspector } from "@/components/setup/setup-inspector"
import type { SetupDraft } from "@/components/setup/use-setup-draft"
import { STEP_IN } from "@/lib/motion"

export function SetupFix({
  setup,
  onFinish,
}: {
  setup: SetupDraft
  onFinish: () => void
}) {
  return (
    <div className={`${STEP_IN} flex flex-col gap-6`}>
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Which ones are wider?
        </h1>
        <p className="text-muted-foreground">
          Click a switch that takes more than one slot. Codes after it shift
          along by themselves.
        </p>
      </div>
      <SetupInspector setup={setup} />
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          onClick={() => {
            setup.setStep("size")
          }}
        >
          <RiArrowLeftLine data-icon="inline-start" />
          Back
        </Button>
        <Button size="lg" className="h-11" onClick={onFinish}>
          That&apos;s my panel
          <RiArrowRightLine data-icon="inline-end" />
        </Button>
      </div>
    </div>
  )
}
