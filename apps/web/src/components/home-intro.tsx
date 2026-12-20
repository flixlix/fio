import { RiFlashlightLine, RiQrScan2Line, RiSearchLine } from "@remixicon/react"
import { cn } from "@workspace/ui/lib/utils"

import { BrandMark } from "@/components/brand-mark"
import { RISE, riseDelay } from "@/lib/motion"

const STEPS = [
  {
    icon: RiQrScan2Line,
    title: "Scan the sticker",
    text: "The QR code on the panel door opens your home.",
  },
  {
    icon: RiSearchLine,
    title: "Say what you need",
    text: "Type the room or the thing, like “kitchen oven”.",
  },
  {
    icon: RiFlashlightLine,
    title: "Find the switch",
    text: "fio shows which switch it is and where it sits.",
  },
]

export function HomeIntro() {
  return (
    <section className="flex flex-col gap-10 px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-10 lg:px-16 lg:py-14">
      <BrandMark variant="lockup" alt="fio" className="h-6 w-auto self-start" />
      <div className="flex flex-col gap-8 lg:my-auto">
        <h1
          className={cn(
            RISE,
            riseDelay(0),
            "max-w-md text-[2rem] leading-[1.1] font-semibold tracking-tight text-balance lg:text-5xl"
          )}
        >
          Know which switch, before you reach the panel.
        </h1>
        <ol className="flex max-w-md flex-col gap-5">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className={cn(RISE, riseDelay(i + 1), "flex gap-4")}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <step.icon aria-hidden className="size-5" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">{step.title}</span>
                <span className="text-sm text-muted-foreground">
                  {step.text}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
