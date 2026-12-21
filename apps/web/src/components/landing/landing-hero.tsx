import { FloatingCards } from "@/components/landing/floating-cards"
import { IPhone } from "@/components/landing/iphone"
import { LandingActions } from "@/components/landing/landing-actions"
import { PhoneAnswer } from "@/components/landing/phone-answer"

const GRID =
  "pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_45%_35%_at_50%_62%,color-mix(in_oklch,var(--color-primary)_12%,transparent),transparent),linear-gradient(to_right,color-mix(in_oklch,var(--color-foreground)_6%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--color-foreground)_6%,transparent)_1px,transparent_1px)] bg-[size:100%_100%,2.5rem_2.5rem,2.5rem_2.5rem] bg-position-[center_top] mask-[radial-gradient(ellipse_75%_70%_at_50%_40%,black,transparent)]"

export function LandingHero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden className={GRID} />
      <div className="mx-auto flex max-w-6xl flex-col items-center px-5 pt-14 pb-20 text-center lg:px-8 lg:pt-20 lg:pb-28">
        <h1 className="max-w-5xl text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-7xl">
          <span className="landing-enter block">Your panel, searchable.</span>{" "}
          <span className="landing-enter block text-muted-foreground [--enter-delay:120ms]">
            On every phone at home.
          </span>
        </h1>
        <LandingActions className="landing-enter mt-8 [--enter-delay:240ms] [--enter-y:0px]" />
        <div className="relative mt-14 flex w-full justify-center lg:mt-16">
          <FloatingCards />
          <figure
            aria-label="fio on an iPhone: searching “bathroom light” answers switch A6, top row, 6th from the left"
            className="landing-enter [zoom:0.62] [--enter-delay:360ms] [--enter-duration:700ms] [--enter-y:24px] sm:[zoom:0.72]"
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
