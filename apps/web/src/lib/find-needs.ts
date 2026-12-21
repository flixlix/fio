import { RiFlashlightLine, RiHashtag, RiToolsLine } from "@remixicon/react"
import type { RemixiconComponentType } from "@remixicon/react"
import type { SiteIndex } from "@workspace/core"

export type Need = "off" | "job" | "code"

export type NeedCopy = {
  title: string
  hint: string
  label: string
  placeholder: string
  icon: RemixiconComponentType
}

const needs: Record<Need, NeedCopy> = {
  off: {
    title: "Something went off",
    hint: "Find the switch that cut it",
    label: "What went off?",
    placeholder: "e.g. kitchen",
    icon: RiFlashlightLine,
  },
  job: {
    title: "I need to switch something off",
    hint: "For a repair or before drilling",
    label: "What are you working on?",
    placeholder: "e.g. bathroom mirror light",
    icon: RiToolsLine,
  },
  code: {
    title: "What does a switch do?",
    hint: "Type its code, like CODE",
    label: "Which switch?",
    placeholder: "e.g. CODE",
    icon: RiHashtag,
  },
}

const EXAMPLE_AT = 3

function exampleCode(index: SiteIndex) {
  return (
    index.breakers.at(EXAMPLE_AT)?.code ?? index.breakers.at(0)?.code ?? "A4"
  )
}

export function needCopy(need: Need, index: SiteIndex): NeedCopy {
  const copy = needs[need]
  const code = exampleCode(index)
  return {
    ...copy,
    hint: copy.hint.replace("CODE", code),
    placeholder: copy.placeholder.replace("CODE", code),
  }
}

const NEEDS = new Set<unknown>(["off", "job", "code"])

export function isNeed(value: unknown): value is Need {
  return NEEDS.has(value)
}

export const SAFETY = "Check with a voltage tester before you touch any wires."
