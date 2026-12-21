import { RiLinksLine } from "@remixicon/react"
import { cn } from "@workspace/ui/lib/utils"

import { QrMark } from "@/components/landing/qr-mark"
import { appUrl } from "@/lib/hosts"
import { RISE, riseDelay } from "@/lib/motion"

const FIRST = 2
const SECOND = 3
const THIRD = 4

const CARD =
  "absolute rounded-2xl border bg-card p-4 text-left shadow-[0_20px_40px_-20px_rgb(0_0_0/0.18)]"

const STRIP = [
  ["A3", "Kitchen"],
  ["A4", "Lights"],
  ["A5", "Oven"],
  ["A6", "Bath"],
] as const

function PrintedStrip() {
  return (
    <div className="grid grid-cols-4 border border-foreground font-mono text-[0.625rem] leading-tight">
      {STRIP.map(([code, label]) => (
        <span key={code} className="border-r p-1.5 last:border-r-0">
          <b className="font-semibold">{code}</b>
          <br />
          {label}
        </span>
      ))}
    </div>
  )
}

function LeftCards() {
  return (
    <>
      <div
        className={cn(
          CARD,
          RISE,
          riseDelay(FIRST),
          "top-10 left-[2%] w-64 -rotate-4 xl:left-[6%]"
        )}
      >
        <p className="mb-2 text-xs text-muted-foreground">
          Row 1 strip, printed
        </p>
        <PrintedStrip />
      </div>
      <div
        className={cn(
          CARD,
          RISE,
          riseDelay(SECOND),
          "top-72 left-[7%] flex w-56 rotate-3 items-center gap-3.5 xl:left-[11%]"
        )}
      >
        <QrMark text={appUrl("/s/demo")} className="size-16 shrink-0" />
        <span className="text-sm leading-snug">Sticker for the panel door</span>
      </div>
      <div
        className={cn(
          RISE,
          riseDelay(THIRD),
          "absolute top-[29rem] left-0 -rotate-2 rounded-full bg-foreground px-4 py-3 text-sm text-background shadow-[0_20px_40px_-20px_rgb(0_0_0/0.4)] xl:left-[3%]"
        )}
      >
        A5 is off. Tap what went dark.
      </div>
    </>
  )
}

function RightCards() {
  return (
    <>
      <div
        className={cn(
          CARD,
          RISE,
          riseDelay(FIRST),
          "top-14 right-[2%] flex w-60 rotate-4 flex-col gap-1 xl:right-[6%]"
        )}
      >
        <span className="font-mono text-xs text-primary">Port 3</span>
        <span className="font-medium">Hallway ceiling</span>
        <span className="text-sm text-muted-foreground">
          Access point · PoE
        </span>
      </div>
      <div
        className={cn(
          CARD,
          RISE,
          riseDelay(SECOND),
          "top-72 right-[7%] flex w-60 -rotate-3 items-center gap-3 xl:right-[10%]"
        )}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <RiLinksLine className="size-[18px]" />
        </span>
        <span className="flex flex-col">
          <span className="text-sm font-medium">Electrician, Tuesday</span>
          <span className="text-xs text-muted-foreground">
            Read-only · ends Friday
          </span>
        </span>
      </div>
      <div
        className={cn(
          CARD,
          RISE,
          riseDelay(THIRD),
          "top-[28rem] right-0 w-52 rotate-2 xl:right-[3%]"
        )}
      >
        <p className="mb-2 text-xs text-muted-foreground">Mapped</p>
        <p className="text-3xl font-semibold tracking-tight">
          18 <span className="text-base text-muted-foreground">of 20</span>
        </p>
        <div className="mt-2 h-1.5 rounded-full bg-muted">
          <div className="h-full w-[90%] rounded-full bg-primary" />
        </div>
      </div>
    </>
  )
}

export function FloatingCards() {
  return (
    <div aria-hidden className="pointer-events-none hidden lg:block">
      <LeftCards />
      <RightCards />
    </div>
  )
}
