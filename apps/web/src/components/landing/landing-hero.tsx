import { cn } from "@workspace/ui/lib/utils"

import { HeroDemo } from "@/components/landing/hero-demo"
import { LandingActions } from "@/components/landing/landing-actions"
import { RISE, riseDelay } from "@/lib/motion"

const ACTIONS = 3
const NOTE = 4

const GRID =
  "pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_50%_40%_at_70%_30%,color-mix(in_oklch,var(--color-primary)_9%,transparent),transparent),linear-gradient(to_right,color-mix(in_oklch,var(--color-foreground)_6%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--color-foreground)_6%,transparent)_1px,transparent_1px)] bg-[size:100%_100%,2.5rem_2.5rem,2.5rem_2.5rem] mask-[radial-gradient(ellipse_80%_70%_at_50%_30%,black,transparent)]"

export function LandingHero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden className={GRID} />
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 pt-12 pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:px-8 lg:pt-20 lg:pb-28">
        <div className="flex flex-col items-start gap-6">
          <p
            className={cn(
              RISE,
              riseDelay(0),
              "rounded-full border bg-background px-3 py-1 text-sm text-muted-foreground"
            )}
          >
            For electrical panels and network cabinets
          </p>
          <h1
            className={cn(
              RISE,
              riseDelay(1),
              "max-w-xl text-[2.5rem] leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl"
            )}
          >
            Know which switch, before you reach the panel.
          </h1>
          <p
            className={cn(
              RISE,
              riseDelay(2),
              "max-w-lg text-lg text-pretty text-muted-foreground"
            )}
          >
            fio turns the faded list inside your panel door into a map anyone at
            home can search. Type the room or the thing, and fio tells you which
            switch to flip and where it sits.
          </p>
          <LandingActions className={cn(RISE, riseDelay(ACTIONS), "pt-2")} />
          <p
            className={cn(
              RISE,
              riseDelay(NOTE),
              "text-sm text-muted-foreground"
            )}
          >
            No account needed to start. Your map stays on your device until you
            sign in.
          </p>
        </div>
        <div
          className={cn(
            RISE,
            riseDelay(ACTIONS),
            "flex justify-center lg:justify-end"
          )}
        >
          <HeroDemo />
        </div>
      </div>
    </section>
  )
}
