import {
  answerFor,
  buildSiteIndex,
  resolveItem,
  searchSite,
} from "@workspace/core"

import { flag, resolveSite, restText, stringOption } from "./command"
import type { Command } from "./command"
import { exitCodes, usageError } from "./errors"
import { itemData, itemLine, resultsData } from "./queries"

const noMatch = exitCodes.notFound

export const which: Command = {
  name: "which",
  summary: "Which breaker (or port) feeds a room, light, socket or appliance",
  usage: "fio which <site> <query...>",
  description: [
    'Answers "which breaker do I switch off for X" the way the viewer and the assistant do (core searchSite, loose).',
    "data.answer is the assistant's text; data.results lists each breaker or port with what matched, everything it feeds, its location and the switch that feeds it.",
    "Exits 3 when nothing matches.",
  ],
  examples: [
    'fio which site_seed "kitchen sockets"',
    "fio which last dishwasher --json",
    "fio which site_seed F7",
  ],
  args: { min: 2, max: Number.POSITIVE_INFINITY },
  run: async ({ args, target }) => {
    const site = await resolveSite(target(), args[0] ?? "")
    const index = buildSiteIndex(site)
    const query = restText(args, 1)
    const results = resultsData(
      index,
      searchSite(index, query, { loose: true })
    )
    return {
      data: { query, answer: answerFor(index, query), results },
      text:
        results.length === 0
          ? `Nothing matches "${query}".`
          : results.map((r) => itemLine(r)).join("\n"),
      exitCode: results.length === 0 ? noMatch : 0,
    }
  },
}

export const search: Command = {
  name: "search",
  summary:
    "Search switches and ports by code, room, thing name or device",
  usage: "fio search <site> <query...> [--loose]",
  description: [
    "Strict search: every word must match (codes like F7 or P3 resolve directly). --loose falls back to the best partial matches.",
    "Exits 3 when nothing matches.",
  ],
  options: {
    loose: {
      type: "boolean",
      description:
        "Return best partial matches when nothing matches every word",
    },
  },
  examples: [
    'fio search site_seed "living room"',
    "fio search last poe --json",
  ],
  args: { min: 2, max: Number.POSITIVE_INFINITY },
  run: async ({ args, options, target }) => {
    const site = await resolveSite(target(), args[0] ?? "")
    const index = buildSiteIndex(site)
    const query = restText(args, 1)
    const results = resultsData(
      index,
      searchSite(index, query, { loose: flag(options, "loose") })
    )
    return {
      data: { query, results },
      text:
        results.length === 0
          ? `Nothing matches "${query}".`
          : results.map((r) => itemLine(r)).join("\n"),
      exitCode: results.length === 0 ? noMatch : 0,
    }
  },
}

export const port: Command = {
  name: "port",
  summary: "Where a patch port leads: room, jack, device and PoE",
  usage: "fio port <site> <n> [--cabinet <ordinal>]",
  description: [
    "<n> is the port number (P3 and 3 both work). --cabinet picks the cabinet by position (1-based) when a site has more than one.",
    "A port inside the cabinet's range with nothing recorded is reported as spare. Exits 3 when the port does not exist.",
  ],
  options: {
    cabinet: {
      type: "string",
      value: "ordinal",
      description: "Cabinet position, default 1",
    },
  },
  examples: ["fio port site_seed 3", "fio port last P12 --json"],
  args: { min: 2, max: 2 },
  run: async ({ args, options, target }) => {
    const site = await resolveSite(target(), args[0] ?? "")
    const n = (args[1] ?? "").replace(/^p(?:ort)?/iu, "")
    if (!/^\d+$/u.test(n)) {
      throw usageError(`"${args[1] ?? ""}" is not a port number`)
    }
    const cabinet = stringOption(options, "cabinet") ?? "1"
    const index = buildSiteIndex(site)
    const item = resolveItem(
      index,
      cabinet === "1" ? `P${n}` : `P${n}~${cabinet}`
    )
    if (item?.type !== "port") {
      return {
        data: null,
        text: `Port ${n} does not exist in cabinet ${cabinet}.`,
        exitCode: noMatch,
      }
    }
    const data = itemData(index, item)
    return { data, text: itemLine(data) }
  },
}

export const ask: Command = {
  name: "ask",
  summary: "Ask the site assistant a question (deterministic mock answer)",
  usage: "fio ask <site> <question...>",
  description: [
    "Returns the same text the mock assistant streams in the app's Ask tab (core answerFor).",
  ],
  examples: [
    'fio ask site_seed "which breaker for the dishwasher?"',
    'fio ask last "what is on PoE" --json',
  ],
  args: { min: 2, max: Number.POSITIVE_INFINITY },
  run: async ({ args, target }) => {
    const site = await resolveSite(target(), args[0] ?? "")
    const question = restText(args, 1)
    const answer = answerFor(buildSiteIndex(site), question)
    return { data: { question, answer }, text: answer }
  },
}
