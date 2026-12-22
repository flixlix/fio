import * as React from "react"
import { Illustration } from "@workspace/illustrations"
import type { IllustrationName } from "@workspace/illustrations"
import { cn } from "@workspace/ui/lib/utils"

import { BrandMark } from "@/components/brand-mark"
import { useMediaQuery, usePageVisible } from "@/lib/hooks"
import { RISE } from "@/lib/motion"

const TIPS: { art: IllustrationName; lead: string; rest: string }[] = [
  {
    art: "search",
    lead: "Something went dark?",
    rest: "Search what stopped, like “kitchen oven”, and fio shows the breaker.",
  },
  {
    art: "scan",
    lead: "Label the panel.",
    rest: "Print the labels and stick the QR code on the door. Scanning it opens this site.",
  },
  {
    art: "share",
    lead: "Not at home?",
    rest: "Send a share link, so whoever stands at the panel sees the same map.",
  },
  {
    art: "ports",
    lead: "Network cabinets too.",
    rest: "Note which port goes to which room, right next to your breakers.",
  },
]

export function HomeIntro() {
  const [shown, setShown] = React.useState({ index: 0, prev: -1 })
  const { index, prev } = shown
  const still = useMediaQuery("(prefers-reduced-motion: reduce)")
  const visible = usePageVisible()

  const show = React.useCallback((i: number) => {
    setShown((s) => (s.index === i ? s : { index: i, prev: s.index }))
  }, [])

  const advance = React.useCallback(() => {
    setShown((s) => ({ index: (s.index + 1) % TIPS.length, prev: s.index }))
  }, [])

  return (
    <div className="flex flex-col gap-10 px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-10 lg:px-16 lg:py-14">
      <BrandMark alt="fio" className="h-6 w-auto self-start" />
      <h1 className="sr-only">fio</h1>
      <section
        aria-roledescription="carousel"
        aria-label="Tips"
        className={cn(
          RISE,
          "group/tips flex max-w-md flex-col gap-6 lg:my-auto"
        )}
      >
        <div className="grid">
          {TIPS.map((tip, i) => (
            <div
              key={tip.lead}
              aria-hidden={i !== index}
              data-tip={tipState(i, index, prev)}
              className="col-start-1 row-start-1 flex flex-col gap-6 transition-[opacity,translate,filter] ease-[cubic-bezier(0.23,1,0.32,1)] data-[tip=leaving]:pointer-events-none data-[tip=leaving]:-translate-y-2 data-[tip=leaving]:opacity-0 data-[tip=leaving]:blur-[2px] data-[tip=leaving]:duration-200 data-[tip=shown]:delay-100 data-[tip=shown]:duration-500 data-[tip=waiting]:pointer-events-none data-[tip=waiting]:translate-y-2 data-[tip=waiting]:opacity-0 data-[tip=waiting]:blur-[2px] data-[tip=waiting]:duration-0"
            >
              <Illustration
                name={tip.art}
                play={i === index ? "run" : "still"}
                className="w-full rounded-2xl"
              />
              <p className="text-xl leading-snug font-semibold tracking-tight text-balance lg:text-2xl">
                {tip.lead}{" "}
                <span className="text-muted-foreground">{tip.rest}</span>
              </p>
            </div>
          ))}
        </div>
        <div className="-mx-2 flex">
          {TIPS.map((tip, i) => (
            <button
              key={tip.lead}
              type="button"
              aria-label={`Tip ${String(i + 1)} of ${String(TIPS.length)}`}
              aria-current={i === index}
              className="group flex size-11 items-center px-2 outline-none"
              onClick={() => {
                show(i)
              }}
            >
              <span className="h-0.5 w-full overflow-hidden rounded-full bg-foreground/15 transition-colors duration-150 ease-out group-hover:bg-foreground/30 group-focus-visible:ring-2 group-focus-visible:ring-ring/50">
                <span
                  className={cn(
                    "block h-full origin-left rounded-full bg-foreground/70",
                    i < index && "scale-x-100",
                    i > index && "scale-x-0",
                    i === index &&
                      (still
                        ? "scale-x-100"
                        : "animate-[fio-tip-fill_7s_linear_both]"),
                    "group-focus-within/tips:[animation-play-state:paused] group-hover/tips:[animation-play-state:paused]",
                    !visible && "[animation-play-state:paused]"
                  )}
                  onAnimationEnd={advance}
                />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

function tipState(i: number, index: number, prev: number) {
  if (i === index) return "shown"
  if (i === prev) return "leaving"
  return "waiting"
}
