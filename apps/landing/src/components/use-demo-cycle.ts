import { useEffect, useState } from "react"

type DemoAnswer = {
  query: string
  code: string
  row: "Top row" | "Bottom row"
  position: string
  slot: number
  alsoOn: string
}

const FIRST: DemoAnswer = {
  query: "bathroom light",
  code: "A6",
  row: "Top row",
  position: "6th from the left",
  slot: 5,
  alsoOn: "Towel heater, mirror light",
}

const ANSWERS: readonly DemoAnswer[] = [
  FIRST,
  {
    query: "kitchen oven",
    code: "A5",
    row: "Top row",
    position: "5th from the left",
    slot: 4,
    alsoOn: "Hob",
  },
  {
    query: "garage sockets",
    code: "A18",
    row: "Bottom row",
    position: "3rd from the right",
    slot: 7,
    alsoOn: "Freezer, garage door",
  },
]

const TYPE_MS = 70
const HOLD_MS = 2800

export function useDemoCycle() {
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState(FIRST.query.length)
  useEffect(() => {
    const reduce = globalThis.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const full = ANSWERS[index]?.query.length ?? 0
    const typing = typed < full
    const id = globalThis.setTimeout(
      () => {
        if (typing) {
          setTyped(typed + 1)
          return
        }
        const next = (index + 1) % ANSWERS.length
        setIndex(next)
        setTyped(reduce ? (ANSWERS[next]?.query.length ?? 0) : 0)
      },
      typing ? TYPE_MS : HOLD_MS
    )
    return () => {
      globalThis.clearTimeout(id)
    }
  }, [index, typed])
  const answer = ANSWERS[index] ?? FIRST
  const ready = typed >= answer.query.length
  const previous = ANSWERS.at(index - 1) ?? FIRST
  return { answer, typed, ready, shown: ready ? answer : previous }
}
