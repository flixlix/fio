import { Button } from "@workspace/ui/components/button"
import { RiAddLine, RiSubtractLine } from "@remixicon/react"

export function StepperField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => {
            onChange(value - 1)
          }}
        >
          <RiSubtractLine />
        </Button>
        <output
          aria-label={label}
          className="w-10 text-center text-base font-semibold tabular-nums"
        >
          {value}
        </output>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => {
            onChange(value + 1)
          }}
        >
          <RiAddLine />
        </Button>
      </div>
    </div>
  )
}
