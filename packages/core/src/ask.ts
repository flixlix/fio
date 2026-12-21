import type { Site } from "./schema"

import { buildSiteIndex } from "./site-index"
import type { IndexEntry, PanelSwitch, SiteIndex } from "./site-index"
import { positionInWords } from "./position"
import { indexPanelOf, protectsRange, searchSite } from "./site-search"
import type { SearchResult, SiteItem } from "./site-search"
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

export type SiteAssistant = {
  ask: (input: AskInput) => AsyncIterable<string>
}

const SAFETY = "Check with a voltage tester before you touch any wires."
const THINKING_MS = 350
const MAX_RESULTS = 3
const POE_QUESTION = /\bpoe\b|powered over/u
const RCD_QUESTION = /\b(?:rcds?|fi|trip|trips|tripped|tripping)\b/u

function answerPoe(index: SiteIndex) {
  const poe = index.ports.filter((p) => p.poe)
  if (poe.length === 0) return "No port in this cabinet is marked as PoE."
  return [
    "These ports power their device over the cable. Unplugging one switches the device off:",
    ...poe.map(
      (p) =>
        `- ${p.key}: ${p.device === "" ? "device" : p.device}, ${p.room}, ${p.jack}`
    ),
  ].join("\n")
}

function answerRcds(index: SiteIndex) {
  if (index.rcds.length === 0) return "This panel has no RCD recorded."
  return [
    "Each RCD cuts all the breakers behind it at once:",
    ...index.rcds.map((r) => {
      const range = protectsRange(r, index)
      return `- ${r.code} (${r.label === "" ? "RCD" : r.label}) protects ${range === "" ? "no breakers yet" : range}`
    }),
    "If one is down, unplug what you used last and push it all the way up.",
    "If it drops again, switch off the breakers behind it, push it up, then switch them on one by one. Leave the one that drops it off and call an electrician.",
  ].join("\n")
}

function thingList(things: { room: string; name: string }[]) {
  return things.map((p) => `${p.room} ${lowerFirst(p.name)}`).join(", ")
}

function placeOf(m: PanelSwitch, index: SiteIndex) {
  const panel = indexPanelOf(index, m)
  return panel ? positionInWords(panel, m) : ""
}

function describeEmpty(m: PanelSwitch, where: string) {
  const name = m.label === "" ? "nothing recorded on it yet" : m.label
  return [`**${m.code}** (${where}): ${name}.`]
}

function describeBreaker(m: PanelSwitch, hits: IndexEntry[], index: SiteIndex) {
  const place = placeOf(m, index)
  if (m.things.length === 0) return describeEmpty(m, place)
  const where = [m.label, place].filter((part) => part !== "").join(", ")
  const others = m.things.filter(
    (p) => !hits.some((h) => h.room === p.room && h.name === p.name)
  )
  const lines =
    hits.length > 0
      ? [`Switch off **${m.code}** (${where}) for ${thingList(hits)}.`]
      : [`**${m.code}** (${where}) feeds:`]
  if (others.length > 0) {
    lines.push(
      hits.length > 0
        ? `It also cuts: ${thingList(others)}.`
        : `- ${thingList(others)}`
    )
  }
  if (m.upstream) {
    lines.push(
      `If you can't find it, ${m.upstream.code} cuts ${protectsRange(m.upstream, index)} together.`
    )
  }
  return lines
}

function describeItem(item: SiteItem, hits: IndexEntry[], index: SiteIndex) {
  if (item.type === "sw") {
    const m = item.sw
    if (m.type === "breaker") return describeBreaker(m, hits, index)
    const name = m.label === "" ? m.type : m.label
    return [`${m.code} is the ${name}: ${placeOf(m, index)}.`]
  }
  const p = item.port
  if (!p) return [`${item.key} is spare. Nothing is recorded for it.`]
  const device = p.device === "" ? "" : `: ${p.device}`
  const poe = p.poe ? " It's powered over the cable (PoE)." : ""
  return [`${item.key} leads to ${p.room}, ${p.jack}${device}.${poe}`]
}

function answerSearch(index: SiteIndex, results: SearchResult[]) {
  const lines = results
    .slice(0, MAX_RESULTS)
    .flatMap(({ item, hits }) => describeItem(item, hits, index))
  if (results.some((r) => r.item.type === "sw")) lines.push(SAFETY)
  return lines.join("\n")
}

export function answerFor(index: SiteIndex, question: string) {
  const q = normalizeText(question)
  if (POE_QUESTION.test(q)) return answerPoe(index)
  if (RCD_QUESTION.test(q)) return answerRcds(index)
  const results = searchSite(index, question, { loose: true })
  if (results.length === 0) {
    return "I couldn't find that in this panel's data. Try naming a room, a light, a socket or a breaker like F4. If it isn't recorded, switch breakers off one at a time and check."
  }
  return answerSearch(index, results)
}

function abortError(signal: AbortSignal) {
  return new Error("The question was cancelled.", { cause: signal.reason })
}

async function wait(ms: number, signal?: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<null>()
  const timer = globalThis.setTimeout(() => {
    resolve(null)
  }, ms)
  signal?.addEventListener(
    "abort",
    () => {
      globalThis.clearTimeout(timer)
      reject(abortError(signal))
    },
    { once: true }
  )
  if (signal?.aborted === true) reject(abortError(signal))
  await promise
}

async function* askMock({
  question,
  site,
  signal,
}: AskInput): AsyncGenerator<string> {
  const text = answerFor(buildSiteIndex(site), question)
  await wait(THINKING_MS, signal)
  for (const part of text.match(/\S+\s*/gu) ?? []) {
    if (signal?.aborted === true) throw abortError(signal)
    yield part
  }
}

export function createMockAssistant(): SiteAssistant {
  return { ask: askMock }
}
