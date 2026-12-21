import type { ReactNode } from "react"

import { QrMark } from "@/components/landing/qr-mark"
import { appUrl } from "@/lib/hosts"

const TILE =
  "grid h-9 place-items-center rounded-md border text-[0.6875rem] text-muted-foreground"
const CHIP = "rounded-full px-3 py-1.5 text-[0.8125rem]"

function DrawSketch() {
  return (
    <>
      <div className="grid grid-cols-6 gap-1">
        {["A1", "A2", "A3", "A4"].map((code) => (
          <span key={code} className={TILE}>
            {code}
          </span>
        ))}
        <span className="grid h-9 place-items-center rounded-md border border-dashed border-primary text-primary">
          +
        </span>
      </div>
      <div className="mt-auto flex flex-wrap gap-1.5">
        {["Breaker", "RCD", "Fill the rest"].map((kind) => (
          <span key={kind} className="rounded-xl bg-muted px-3 py-2 text-sm">
            {kind}
          </span>
        ))}
      </div>
    </>
  )
}

function WalkSketch() {
  return (
    <>
      <span className="text-sm text-muted-foreground">A5 is off</span>
      <span className="flex flex-wrap gap-1.5">
        <span
          className={`${CHIP} landing-pick border-[1.5px] border-primary text-primary`}
        >
          Oven
        </span>
        <span
          className={`${CHIP} landing-pick border-[1.5px] border-primary text-primary [--pick-delay:0.6s]`}
        >
          Hob
        </span>
        <span className={`${CHIP} border`}>Kitchen light</span>
      </span>
      <span className="landing-press mt-auto grid h-10 place-items-center rounded-xl bg-foreground text-sm text-background">
        Next switch
      </span>
    </>
  )
}

const LABELS = [
  ["A1 Main", "A2 RCD", "A3 Kitchen", "A4 Lights"],
  ["A5 Oven", "A6 Bath", "A7 Hall", "A8 Living"],
]

function StickSketch() {
  return (
    <>
      {LABELS.map((row) => (
        <div
          key={row[0]}
          className="grid grid-cols-4 border border-foreground font-mono text-[0.625rem] leading-tight"
        >
          {row.map((label) => (
            <span key={label} className="border-r p-1.5 last:border-r-0">
              <b className="font-semibold">{label.split(" ")[0]}</b>
              <br />
              {label.split(" ")[1]}
            </span>
          ))}
        </div>
      ))}
      <QrMark text={appUrl("/s/demo")} className="mt-auto size-14 self-end" />
    </>
  )
}

function Step({
  title,
  text,
  children,
}: {
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <li className="landing-reveal flex flex-col gap-6 overflow-hidden rounded-[1.75rem] bg-muted/60 px-7 pt-7 sm:px-8 sm:pt-8">
      <p className="text-lg">
        <span className="font-medium">{title}</span>{" "}
        <span className="text-muted-foreground">{text}</span>
      </p>
      <div
        aria-hidden
        className="flex h-56 flex-col gap-2 rounded-t-[1.25rem] border border-b-0 bg-card p-5 select-none"
      >
        {children}
      </div>
    </li>
  )
}

export function LandingSteps() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="steps-title"
      className="scroll-mt-16 border-t bg-background"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-24 lg:gap-14 lg:px-8 lg:py-32">
        <h2
          id="steps-title"
          className="max-w-xl text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-5xl"
        >
          Three steps.{" "}
          <span className="text-muted-foreground">You only do them once.</span>
        </h2>
        <ol className="landing-stagger grid gap-5 md:grid-cols-3">
          <Step title="Draw it." text="Rows and switches, by tapping.">
            <DrawSketch />
          </Step>
          <Step title="Walk it." text="Flip one off, tap what went dark.">
            <WalkSketch />
          </Step>
          <Step title="Stick it." text="Strips under rows, QR on the door.">
            <StickSketch />
          </Step>
        </ol>
      </div>
    </section>
  )
}
