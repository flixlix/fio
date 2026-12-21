import { RiArrowRightLine, RiQrCodeLine } from "@remixicon/react"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { BrandMark } from "@/components/brand-mark"

const OLD_LIST = [
  ["1", "Kitchen", false],
  ["2", "Lights upst?", true],
  ["3", "", true],
  ["4", "Garage (old)", true],
  ["5", "Sockets", false],
  ["6", "??", true],
] as const

const NEW_STRIP = [
  ["A1", "Kitchen sockets"],
  ["A2", "Upstairs lights"],
  ["A3", "Oven, hob"],
  ["A4", "Garage, freezer"],
  ["A5", "Living room"],
  ["A6", "Bathroom"],
] as const

function Before() {
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-muted p-6">
      <span className="text-sm font-medium text-muted-foreground">Today, inside the panel door</span>
      <ul className="flex flex-col divide-y divide-foreground/10 text-muted-foreground">
        {OLD_LIST.map(([n, label, faded]) => (
          <li key={n} className="flex gap-4 py-2">
            <span className="w-4 tabular-nums">{n}</span>
            <span className={cn(faded && "line-through decoration-foreground/30 opacity-50")}>
              {label === "" ? "…" : label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function After() {
  return (
    <div className="flex flex-col gap-3 rounded-3xl border-2 border-primary bg-card p-6">
      <span className="text-sm font-medium text-primary">With fio</span>
      <ul className="flex flex-col divide-y">
        {NEW_STRIP.map(([code, label]) => (
          <li key={code} className="flex gap-4 py-2">
            <span className="w-8 font-semibold tabular-nums">{code}</span>
            <span>{label}</span>
          </li>
        ))}
      </ul>
      <span className="flex items-center gap-2 pt-1 text-sm text-muted-foreground">
        <RiQrCodeLine aria-hidden className="size-5" /> Scan the door to search it
      </span>
    </div>
  )
}

const MOMENTS = [
  {
    when: "The power just tripped.",
    fio: "Search “A4” and see it feeds the garage and the freezer, before you flip it back.",
    shows: ["A4", "Garage sockets, freezer", "Bottom row, far left"],
  },
  {
    when: "You’re changing a ceiling light.",
    fio: "Type “bedroom light”. Cut one breaker. The Wi-Fi and the fridge stay on.",
    shows: ["A7", "Bedroom lights", "Top row, 3rd from the right"],
  },
  {
    when: "The electrician is on the clock.",
    fio: "Send a read-only share link. Revoke it when they leave.",
    shows: ["Link", "Electrician, 21 Dec", "Expires in 7 days"],
  },
  {
    when: "You’re handing over the keys.",
    fio: "Print a fresh label sheet and leave the next people a panel that explains itself.",
    shows: ["Print", "Label sheet", "6 strips, 1 QR code"],
  },
] as const

function Moment({ moment, flip }: { moment: (typeof MOMENTS)[number]; flip: boolean }) {
  const [code, title, line] = moment.shows
  return (
    <li className={cn("grid items-center gap-8 sm:grid-cols-2", flip && "sm:[&>*:first-child]:order-2")}>
      <div className="flex flex-col gap-2">
        <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{moment.when}</h3>
        <p className="text-lg text-muted-foreground">{moment.fio}</p>
      </div>
      <div className="flex items-center gap-4 rounded-2xl border bg-card p-5">
        <span className="grid h-14 min-w-16 place-items-center rounded-2xl border-2 border-primary px-3 text-lg font-semibold text-primary">
          {code}
        </span>
        <span className="flex flex-col">
          <span className="font-medium">{title}</span>
          <span className="text-sm text-muted-foreground">{line}</span>
        </span>
      </div>
    </li>
  )
}

export function LandingVariantC() {
  return (
    <div className="min-h-svh pb-24">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <BrandMark alt="fio" className="h-6 w-auto" />
        <a href="/setup" className={cn(buttonVariants(), "h-10 px-4")}>
          Get started
        </a>
      </header>
      <main>
        <section className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-14 pb-24 sm:pt-20">
          <div className="flex max-w-3xl flex-col gap-5">
            <h1 className="text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl">
              The list in your panel door is wrong.
            </h1>
            <p className="max-w-xl text-xl text-muted-foreground">
              Written by someone who moved out years ago, faded, half guesses. fio replaces it with a map you can search from your phone.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Before />
            <After />
          </div>
        </section>
        <section className="border-t">
          <div className="mx-auto flex max-w-5xl flex-col gap-16 px-5 py-24">
            <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
              When it matters
            </h2>
            <ol className="flex flex-col gap-20">
              {MOMENTS.map((moment, i) => (
                <Moment key={moment.when} moment={moment} flip={i % 2 === 1} />
              ))}
            </ol>
          </div>
        </section>
        <section className="border-t bg-foreground text-background">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-24 text-center">
            <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Fix the list once. For everyone who opens that door after you.
            </h2>
            <a href="/setup" className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")}>
              Map your panel
              <RiArrowRightLine data-icon="inline-end" />
            </a>
          </div>
        </section>
      </main>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 p-3 backdrop-blur sm:hidden">
        <a href="/setup" className={cn(buttonVariants({ size: "lg" }), "h-12 w-full text-base")}>
          Map your panel
        </a>
      </div>
    </div>
  )
}
