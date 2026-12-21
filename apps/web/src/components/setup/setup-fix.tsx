import { Button } from "@workspace/ui/components/button"
import { RiArrowLeftLine, RiArrowRightLine } from "@remixicon/react"

import { SetupInspector } from "@/components/setup/setup-inspector"
import { SetupPresets } from "@/components/setup/setup-presets"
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
          Click what&apos;s different
        </h1>
        <p className="text-muted-foreground">
          Anything you don&apos;t touch stays a breaker. Codes after a change
          shift along by themselves.
        </p>
      </div>
      <SetupPresets setup={setup} />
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
