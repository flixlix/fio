import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

import { BrandMark } from "@/components/brand-mark"
import { useMediaQuery } from "@/lib/hooks"

const TIPS = [
  {
    lead: "Something went dark?",
    rest: "Search what stopped, like “kitchen oven”, and fio shows the breaker.",
  },
  {
    lead: "Label the panel.",
    rest: "Print the labels and stick the QR code on the door. Scanning it opens this site.",
  },
  {
    lead: "Not at home?",
    rest: "Send a share link, so whoever stands at the panel sees the same map.",
  },
  {
    lead: "Network cabinets too.",
    rest: "Note which port goes to which room, right next to your breakers.",
  },
]

export function HomeIntro() {
  const [index, setIndex] = React.useState(0)
  const still = useMediaQuery("(prefers-reduced-motion: reduce)")

  const advance = React.useCallback(() => {
    setIndex((i) => (i + 1) % TIPS.length)
  }, [])

  return (
    <div className="flex flex-col gap-10 px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-10 lg:px-16 lg:py-14">
      <BrandMark alt="fio" className="h-6 w-auto self-start" />
      <h1 className="sr-only">fio</h1>
      <section
        aria-roledescription="carousel"
        aria-label="Tips"
        className="group/tips flex max-w-md flex-col gap-6 lg:my-auto"
      >
        <div className="grid">
          {TIPS.map((tip, i) => (
            <p
              key={tip.lead}
              aria-hidden={i !== index}
              data-active={i === index}
              className="col-start-1 row-start-1 text-2xl leading-snug font-semibold tracking-tight text-balance transition-[opacity,translate,filter] duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] data-[active=false]:pointer-events-none data-[active=false]:translate-y-1.5 data-[active=false]:opacity-0 data-[active=false]:blur-[2px] lg:text-3xl"
            >
              {tip.lead}{" "}
              <span className="text-muted-foreground">{tip.rest}</span>
            </p>
          ))}
        </div>
        <div className="-mx-1 flex">
          {TIPS.map((tip, i) => (
            <button
              key={tip.lead}
              type="button"
              aria-label={`Tip ${String(i + 1)} of ${String(TIPS.length)}`}
              aria-current={i === index}
              className="group flex h-6 w-9 items-center px-1 outline-none"
              onClick={() => {
                setIndex(i)
              }}
            >
              <span className="h-0.5 w-full overflow-hidden rounded-full bg-foreground/15 group-hover:bg-foreground/25 group-focus-visible:ring-2 group-focus-visible:ring-ring/50">
                <span
                  className={cn(
                    "block h-full origin-left rounded-full bg-foreground/70",
                    i < index && "scale-x-100",
                    i > index && "scale-x-0",
                    i === index &&
                      (still
                        ? "scale-x-100"
                        : "animate-[fio-tip-fill_7s_linear_both]"),
                    "group-focus-within/tips:[animation-play-state:paused] group-hover/tips:[animation-play-state:paused]"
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
