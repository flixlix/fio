import { buildSiteIndex, searchSite } from "@workspace/core"

import { flag, resolveSite, restText } from "./command"
import type { Command } from "./command"
import { exitCodes } from "./errors"
import { resultLine, resultsData } from "./queries"

const noMatch = exitCodes.notFound

export const which: Command = {
  name: "which",
  summary: "Which breaker feeds a room, light, socket or appliance",
  usage: "fio which <site> <query...>",
  description: [
    'Answers "which breaker do I switch off for X" the way the viewer does (core searchSite, loose).',
    "data.results lists each switch with what matched, everything it feeds, its location and the switch that feeds it.",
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
      data: { query, results },
      text:
        results.length === 0
          ? `Nothing matches "${query}".`
          : results.map((r) => resultLine(r)).join("\n"),
      exitCode: results.length === 0 ? noMatch : 0,
    }
  },
}

export const search: Command = {
  name: "search",
  summary: "Search switches by code, room or thing name",
  usage: "fio search <site> <query...> [--loose]",
  description: [
    "Strict search: every word must match (codes like F7 resolve directly). --loose falls back to the best partial matches.",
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
    "fio search last oven --json",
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
          : results.map((r) => resultLine(r)).join("\n"),
      exitCode: results.length === 0 ? noMatch : 0,
    }
  },
}
