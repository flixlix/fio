import { splitCode } from "./codes"
import type { Op } from "./op-types"
import { panelLetter } from "./panel-fill"
import type { Panel } from "./schema"

const alphabetSize = 26

function prefixes(panel: Panel): string[] {
  return panel.switches
    .map((sw) => splitCode(sw.code))
    .filter(({ prefix, n }) => prefix !== "" && n !== null)
    .map(({ prefix }) => prefix.toUpperCase())
}

export function letterOnCodes(panel: Panel): string | null {
  const counts = new Map<string, number>()
  for (const prefix of prefixes(panel)) {
    counts.set(prefix, (counts.get(prefix) ?? 0) + 1)
  }
  const [most] = [...counts].toSorted(([, a], [, b]) => b - a)
  return most?.[0] ?? null
}

export function letterChoices(panels: Panel[], panel?: Panel): string[] {
  const own = panel ? letterOnCodes(panel) : null
  const others = panels
    .filter((p) => p.id !== panel?.id)
    .flatMap((p) => prefixes(p))
  const taken = new Set(
    [...others, ...(panel ? prefixes(panel) : [])].filter((p) => p !== own)
  )
  const letters = Array.from({ length: alphabetSize }, (_, i) => panelLetter(i))
  const free = letters.filter((l) => !taken.has(l) && l !== own)
  return own === null ? free : [own, ...free].toSorted()
}

export function letterFor(panels: Panel[], panel: Panel): string {
  return (
    letterOnCodes(panel) ??
    letterChoices(panels, panel)[0] ??
    panelLetter(panels.length)
  )
}

export function letterOps(panel: Panel, letter: string): Op[] {
  const own = letterOnCodes(panel)
  if (own === null || own === letter) return []
  return panel.switches.flatMap((sw) => {
    const { prefix, n } = splitCode(sw.code)
    if (n === null || prefix.toUpperCase() !== own) return []
    return [
      {
        type: "switch.update" as const,
        panelId: panel.id,
        switchId: sw.id,
        patch: { code: `${letter}${n}` },
      },
    ]
  })
}
