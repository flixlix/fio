import { RiArrowRightLine, RiSearchLine } from "@remixicon/react"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"

import { BrandGlyph, BrandMark } from "@/components/brand-mark"

type Answer = {
  words: string[]
  code: string
  thing: string
  row: string
  place: string
  strip: string[]
}

const TOP = ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10"]
const BOTTOM = ["A11", "A12", "A13", "A14", "A15", "A16", "A17", "A18", "A19"]

const ANSWERS: Answer[] = [
  { words: ["kitchen", "oven", "hob"], code: "A5", thing: "Oven, hob", row: "Top row", place: "5th from the left", strip: TOP },
  { words: ["garage", "freezer"], code: "A17", thing: "Garage sockets, freezer", row: "Bottom row", place: "3rd from the right", strip: BOTTOM },
  { words: ["office", "desk"], code: "A13", thing: "Desk sockets, office light", row: "Bottom row", place: "3rd from the left", strip: BOTTOM },
  { words: ["bathroom", "towel", "heater"], code: "A8", thing: "Bathroom, towel heater", row: "Top row", place: "3rd from the right", strip: TOP },
  { words: ["hallway", "hall", "light"], code: "A3", thing: "Hallway lights", row: "Top row", place: "3rd from the left", strip: TOP },
]

const CHIPS = ["kitchen oven", "garage", "office desk", "hallway light"]

function find(query: string): Answer | null {
  const q = query.trim().toLowerCase()
  if (q === "") return null
  return ANSWERS.find((a) => a.words.some((w) => q.includes(w) || w.startsWith(q))) ?? null
}

function AnswerView({ answer }: { answer: Answer }) {
  return (
    <div className="flex flex-col gap-5 text-left">
      <div className="flex items-center gap-4">
        <span className="grid h-16 min-w-20 place-items-center rounded-2xl border-2 border-primary text-2xl font-semibold text-primary tabular-nums">
          {answer.code}
        </span>
        <div className="flex flex-col">
          <span className="text-lg font-semibold">Switch off {answer.code}</span>
          <span className="text-muted-foreground">
            {answer.row}, {answer.place}
          </span>
          <span className="text-sm text-muted-foreground">Feeds {answer.thing}</span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">{answer.row}</span>
        <div className="flex gap-1">
          {answer.strip.map((code) => (
            <span
              key={code}
              className={cn(
                "grid h-12 flex-1 place-items-center rounded-md border text-[0.6875rem] font-medium text-muted-foreground tabular-nums",
                code === answer.code && "border-primary text-primary ring-1 ring-primary"
              )}
            >
              {code}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function TryIt() {
  const [query, setQuery] = useState("kitchen oven")
  const answer = find(query)
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <label className="flex h-16 items-center gap-3 rounded-2xl border bg-card px-5 shadow-[0_12px_40px_-16px_rgb(0_0_0/0.2)] focus-within:ring-3 focus-within:ring-ring/40">
        <RiSearchLine aria-hidden className="size-6 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Try a lookup in the demo home"
          placeholder="Try “garage” or “office desk”"
          className="h-full flex-1 bg-transparent text-lg outline-none"
        />
      </label>
      <div className="flex flex-wrap justify-center gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setQuery(chip)}
            className="rounded-full border px-3 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {chip}
          </button>
        ))}
      </div>
      <div className="min-h-44 rounded-3xl border bg-card p-5">
        {answer ? (
          <AnswerView answer={answer} />
        ) : (
          <p className="grid h-34 place-items-center text-muted-foreground">
            Nothing called that in the demo home yet.
          </p>
        )}
      </div>
    </div>
  )
}

const STEPS = [
  ["Draw your panel", "Tap in rows and switches. fio numbers them for you."],
  ["Walk around once", "Switch a breaker off, tap what went dead. Repeat."],
  ["Stick the labels on", "A strip under every row, a QR code on the door."],
]

export function LandingVariantB() {
  return (
    <div className="min-h-svh">
      <header className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
        <BrandMark alt="fio" className="h-6 w-auto" />
        <a href="/sign-in" className="text-sm font-medium text-muted-foreground hover:text-foreground">
          Sign in
        </a>
      </header>
      <main>
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-5 pt-14 pb-24 text-center sm:pt-24">
          <BrandGlyph className="size-12" />
          <h1 className="text-5xl font-semibold tracking-tight text-balance sm:text-7xl">
            Which switch is it?
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            Ask fio like you’d ask whoever wired the house. This is a real demo home. Go on, try it.
          </p>
          <TryIt />
          <a href="/setup" className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")}>
            Now map your own panel
            <RiArrowRightLine data-icon="inline-end" />
          </a>
        </section>
        <section className="border-t">
          <ol className="mx-auto grid max-w-5xl gap-10 px-5 py-20 sm:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="flex flex-col gap-2">
                <span className="text-5xl font-semibold text-primary/25 tabular-nums">{i + 1}</span>
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="border-t bg-muted/40">
          <div className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-20 sm:grid-cols-2">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-semibold tracking-tight">And the network cabinet.</h2>
              <p className="text-muted-foreground">
                Every port, the wall jack it leads to, and what’s plugged in. Ask “office” and see both the breaker and the cable.
              </p>
            </div>
            <ul className="divide-y rounded-2xl border bg-card text-sm">
              {[["Port 3", "Office, left", "Desk PC"], ["Port 4", "Office, right", "Spare"], ["Port 7", "Hallway ceiling", "Access point · PoE"], ["Port 9", "Front door", "Doorbell camera · PoE"]].map(([port, jack, device]) => (
                <li key={port} className="flex items-center gap-4 px-4 py-3">
                  <span className="w-14 font-semibold tabular-nums">{port}</span>
                  <span className="flex-1">{jack}</span>
                  <span className="text-muted-foreground">{device}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-24 text-center">
          <h2 className="text-4xl font-semibold tracking-tight text-balance">Map it once. No guessing later.</h2>
          <a href="/setup" className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")}>
            Map your panel
          </a>
          <p className="text-sm text-muted-foreground">No account needed to start.</p>
        </section>
      </main>
    </div>
  )
}
