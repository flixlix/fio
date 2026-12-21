import { RiSearchLine } from "@remixicon/react"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect, useState } from "react"

type DemoSwitch = { code: string; style: { gridColumn: string } }

function demoSwitch(code: string, slots = 1): DemoSwitch {
  return { code, style: { gridColumn: `span ${slots}` } }
}

const WIDE = 2

function codes(list: string): DemoSwitch[] {
  return list.split(" ").map((code) => demoSwitch(code))
}

const ROWS: DemoSwitch[][] = [
  [
    demoSwitch("A1", WIDE),
    demoSwitch("A2", WIDE),
    ...codes("A3 A4 A5 A6 A7 A8 A9 A10"),
  ],
  [
    demoSwitch("A11", WIDE),
    ...codes("A12 A13 A14 A15 A16 A17 A18 A19 A20 A21"),
  ],
]

const ANSWERS = [
  {
    query: "kitchen oven",
    code: "A5",
    position: "Top row, 5th from the left",
    feeds: "Oven, hob",
  },
  {
    query: "garage sockets",
    code: "A19",
    position: "Bottom row, 3rd from the right",
    feeds: "Garage sockets, freezer",
  },
  {
    query: "office desk",
    code: "A13",
    position: "Bottom row, 3rd from the left",
    feeds: "Desk sockets, office light",
  },
] as const

const TYPE_MS = 70
const HOLD_MS = 2600

function useDemoCycle() {
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState<number>(ANSWERS[0].query.length)
  useEffect(() => {
    const reduce = globalThis.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const full = ANSWERS[index]?.query.length ?? 0
    if (typed < full) {
      const id = globalThis.setTimeout(() => {
        setTyped(typed + 1)
      }, TYPE_MS)
      return () => {
        globalThis.clearTimeout(id)
      }
    }
    const id = globalThis.setTimeout(() => {
      const next = (index + 1) % ANSWERS.length
      setIndex(next)
      setTyped(reduce ? (ANSWERS[next]?.query.length ?? 0) : 0)
    }, HOLD_MS)
    return () => {
      globalThis.clearTimeout(id)
    }
  }, [index, typed])
  const answer = ANSWERS[index] ?? ANSWERS[0]
  return { answer, typed, ready: typed >= answer.query.length }
}

function DemoRow({
  row,
  active,
}: {
  row: DemoSwitch[]
  active: string | null
}) {
  return (
    <div className="grid grid-cols-12 gap-1">
      {row.map((sw) => (
        <span
          key={sw.code}
          style={sw.style}
          className={cn(
            "grid h-11 place-items-center rounded-md border bg-card text-[0.6875rem] font-medium text-muted-foreground tabular-nums transition-[color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] sm:h-14 sm:text-xs",
            sw.code === active &&
              "border-primary text-primary shadow-[0_0_0_1px_var(--color-primary)]"
          )}
        >
          {sw.code}
        </span>
      ))}
    </div>
  )
}

export function HeroDemo() {
  const { answer, typed, ready } = useDemoCycle()
  return (
    <figure
      aria-label="fio answering “kitchen oven” with switch A5, top row, 5th from the left"
      className="relative w-full max-w-xl"
    >
      <div
        aria-hidden
        className="flex flex-col gap-4 rounded-3xl border bg-background/80 p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_48px_-24px_rgb(0_0_0/0.18)] backdrop-blur sm:p-5"
      >
        <div className="flex h-12 items-center gap-3 rounded-2xl border bg-card px-4 text-base">
          <RiSearchLine className="size-5 shrink-0 text-muted-foreground" />
          <span className="truncate">
            {answer.query.slice(0, typed)}
            <span className="ml-px inline-block h-5 w-px translate-y-1 animate-pulse bg-foreground motion-reduce:animate-none" />
          </span>
        </div>
        <div
          className={cn(
            "flex items-center gap-4 rounded-2xl bg-muted/60 p-4 transition-opacity duration-300",
            ready ? "opacity-100" : "opacity-0"
          )}
        >
          <span className="grid h-14 min-w-16 place-items-center rounded-2xl border-2 border-primary bg-card px-3 text-xl font-semibold text-primary tabular-nums">
            {answer.code}
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium">Switch off {answer.code}</span>
            <span className="truncate text-sm text-muted-foreground">
              {answer.position} · {answer.feeds}
            </span>
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between px-0.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Main panel</span>
            <span>2 rows · 21 switches</span>
          </div>
          {ROWS.map((row) => (
            <DemoRow
              key={row[0]?.code}
              row={row}
              active={ready ? answer.code : null}
            />
          ))}
        </div>
      </div>
    </figure>
  )
}
