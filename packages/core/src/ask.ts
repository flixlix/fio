import type { Site } from "./schema"
import {
  buildSiteIndex,
  locationOf,
  protectsRange,
  searchSite,
} from "./site-index"
import type { SiteIndex } from "./site-index"
import { lowerFirst, normalizeText } from "./text"

export type AskRole = "user" | "assistant"

export type AskMessage = {
  id: string
  role: AskRole
  text: string
}

export type AskInput = {
  question: string
  history: AskMessage[]
  site: Site
  signal?: AbortSignal
}

export interface SiteAssistant {
  ask(input: AskInput): AsyncIterable<string>
}

const SAFETY = "Check with a voltage tester before you touch any wires."

function answerFor(index: SiteIndex, question: string) {
  const q = normalizeText(question)

  if (/\bpoe\b|powered over/.test(q)) {
    const poe = index.ports.filter((p) => p.poe)
    if (!poe.length) return "No port in this cabinet is marked as PoE."
    return [
      "These ports power their device over the cable. Unplugging one switches the device off:",
      ...poe.map(
        (p) => `- ${p.key}: ${p.device || "device"}, ${p.room}, ${p.jack}`
      ),
    ].join("\n")
  }

  if (/\b(rcd|rcds|fi|trip|trips|tripped|tripping)\b/.test(q)) {
    if (!index.rcds.length) return "This panel has no RCD recorded."
    return [
      "Each RCD cuts all the breakers behind it at once:",
      ...index.rcds.map(
        (r) =>
          `- ${r.code} (${r.label || "RCD"}) protects ${protectsRange(r, index) || "no breakers yet"}`
      ),
      "If one trips again right after you reset it, switch off the breakers behind it, reset the RCD, then switch them back on one at a time. The one that trips it is the faulty circuit.",
    ].join("\n")
  }

  const results = searchSite(index, question, { loose: true })
  if (!results.length) {
    return "I couldn't find that in this panel's data. Try naming a room, a light, a socket or a breaker like F4. If it isn't recorded, switch breakers off one at a time and check."
  }

  const lines: string[] = []
  for (const { item, hits } of results.slice(0, 3)) {
    if (item.type === "module") {
      const m = item.module
      if (m.type !== "breaker") {
        lines.push(
          `${m.code} is the ${m.label || m.type}, at ${locationOf(m)}.`
        )
        continue
      }
      const where = `${m.label}, ${locationOf(m).toLowerCase()}`
      if (hits.length) {
        lines.push(
          `Switch off **${m.code}** (${where}) for ${hits.map((h) => `${h.room} ${lowerFirst(h.name)}`).join(", ")}.`
        )
      } else {
        lines.push(`**${m.code}** (${where}) feeds:`)
      }
      const others = m.points.filter(
        (p) => !hits.some((h) => h.room === p.room && h.name === p.name)
      )
      if (others.length) {
        const list = others
          .map((p) => `${p.room} ${lowerFirst(p.name)}`)
          .join(", ")
        lines.push(hits.length ? `It also cuts: ${list}.` : `- ${list}`)
      }
      if (m.upstream) {
        lines.push(
          `If you can't find it, ${m.upstream.code} cuts ${protectsRange(m.upstream, index)} together.`
        )
      }
    } else if (item.port) {
      const p = item.port
      lines.push(
        `${item.key} leads to ${p.room}, ${p.jack}${p.device ? `: ${p.device}` : ""}.${p.poe ? " It's powered over the cable (PoE)." : ""}`
      )
    } else {
      lines.push(`${item.key} is spare. Nothing is recorded for it.`)
    }
  }
  if (results.some((r) => r.item.type === "module")) lines.push(SAFETY)
  return lines.join("\n")
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const t = setTimeout(resolve, ms)
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t)
        reject(signal.reason)
      },
      { once: true }
    )
  })
}

export function createMockAssistant(): SiteAssistant {
  return { ask: askMock }
}

async function* askMock({
  question,
  site,
  signal,
}: AskInput): AsyncGenerator<string> {
  const text = answerFor(buildSiteIndex(site), question)
  await wait(350, signal)
  const parts = text.match(/\S+\s*/g) ?? []
  for (const part of parts) {
    await wait(18, signal)
    yield part
  }
}
