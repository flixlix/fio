import { Button } from "@workspace/ui/components/button"
import { RiArrowLeftLine, RiArrowRightLine } from "@remixicon/react"

import { SiteLinkButton } from "@/components/editor/site-link-button"
import { stepInfo, steps } from "@/components/editor/setup-wizard-steps"
import type { Step } from "@/components/editor/setup-wizard-steps"

export function WizardFooter({
  siteId,
  step,
  onGo,
}: {
  siteId: string
  step: Step
  onGo: (step: Step) => void
}) {
  const index = steps.indexOf(step)
  const prev = steps[index - 1] ?? null
  const next = steps[index + 1] ?? null
  return (
    <>
      <Button
        variant="ghost"
        size="lg"
        disabled={prev === null}
        onClick={() => {
          if (prev !== null) onGo(prev)
        }}
      >
        <RiArrowLeftLine data-icon="inline-start" />
        Back
      </Button>
      <span className="flex-1" />
      {next === null ? (
        <SiteLinkButton siteId={siteId} target="edit" size="lg">
          Go to the editor
          <RiArrowRightLine data-icon="inline-end" />
        </SiteLinkButton>
      ) : (
        <Button
          size="lg"
          onClick={() => {
            onGo(next)
          }}
        >
          Next: {stepInfo[next].short}
          <RiArrowRightLine data-icon="inline-end" />
        </Button>
      )}
    </>
  )
}
