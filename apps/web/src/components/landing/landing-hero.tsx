import { cn } from "@workspace/ui/lib/utils"

import { FloatingCards } from "@/components/landing/floating-cards"
import { IPhone } from "@/components/landing/iphone"
import { LandingActions } from "@/components/landing/landing-actions"
import { PhoneAnswer } from "@/components/landing/phone-answer"
import { RISE, riseDelay } from "@/lib/motion"

const GRID =
  "pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_45%_35%_at_50%_62%,color-mix(in_oklch,var(--color-primary)_12%,transparent),transparent),linear-gradient(to_right,color-mix(in_oklch,var(--color-foreground)_6%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--color-foreground)_6%,transparent)_1px,transparent_1px)] bg-[size:100%_100%,2.5rem_2.5rem,2.5rem_2.5rem] bg-position-[center_top] mask-[radial-gradient(ellipse_75%_70%_at_50%_40%,black,transparent)]"

export function LandingHero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden className={GRID} />
      <div className="mx-auto flex max-w-6xl flex-col items-center px-5 pt-14 pb-20 text-center lg:px-8 lg:pt-20 lg:pb-28">
        <h1
          className={cn(
            RISE,
            riseDelay(0),
            "max-w-5xl text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-7xl"
          )}
        >
          Your panel, searchable.{" "}
          <span className="text-muted-foreground sm:block">
            On every phone at home.
          </span>
        </h1>
        <LandingActions className={cn(RISE, riseDelay(1), "mt-8")} />
        <div className="relative mt-14 flex w-full justify-center lg:mt-16">
          <FloatingCards />
          <figure
            aria-label="fio on an iPhone: searching “bathroom light” answers switch A6, top row, 6th from the left"
            className={cn(
              RISE,
              riseDelay(1),
              "[zoom:0.62] drop-shadow-[0_40px_50px_rgb(0_40_80/0.22)] sm:[zoom:0.72]"
            )}
          >
            <IPhone>
              <div aria-hidden className="h-full">
                <PhoneAnswer />
              </div>
            </IPhone>
          </figure>
        </div>
      </div>
    </section>
  )
}
