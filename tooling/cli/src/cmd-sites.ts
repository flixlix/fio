import { newSite, siteIssues, siteStats } from "@workspace/core"

import { flag, resolveSite, stringOption } from "./command"
import type { Command } from "./command"
import { issueCounts, siteLines } from "./render"

export const list: Command = {
  name: "list",
  summary: "List the sites in the target, most recently updated first",
  usage: "fio list",
  description: ["Prints one line per site: id, name, version and updatedAt."],
  examples: ["fio list", "fio list --json"],
  args: { min: 0, max: 0 },
  run: async ({ target }) => {
    const sites = await target().repository.list()
    return {
      data: sites,
      text:
        sites.length === 0
          ? "No sites. Create one with `fio seed` or `fio create <name>`."
          : sites
              .map(
                (s) =>
                  `${s.id}  ${s.name}  v${String(s.version)}  ${s.updatedAt}`
              )
              .join("\n"),
    }
  },
}

export const show: Command = {
  name: "show",
  summary: "Show a site: floors, rooms, panel rows, ports and issue counts",
  usage: "fio show <site>",
  description: [
    "<site> is a site id, a site name (case-insensitive) or `last` for the most recently updated site.",
    "With --json, data holds { site, stats, issues } where site is the full document.",
  ],
  examples: ["fio show site_seed", "fio show last --json"],
  args: { min: 1, max: 1 },
  run: async ({ args, target }) => {
    const site = await resolveSite(target(), args[0] ?? "")
    const issues = siteIssues(site)
    return {
      data: { site, stats: siteStats(site), issues: issueCounts(issues) },
      text: siteLines(site).join("\n"),
    }
  },
}

export const create: Command = {
  name: "create",
  summary: "Create an empty site with one panel and one cabinet",
  usage: "fio create <name> [--id <id>] [--no-panel] [--no-cabinet]",
  description: [
    "Creates a site the way the setup flow does (core newSite) and saves it to the target.",
    "Prints the new site id. Use `fio apply` to add floors, switches and ports.",
  ],
  options: {
    id: {
      type: "string",
      value: "id",
      description: "Use this site id instead of a random one",
    },
    panel: {
      type: "boolean",
      description: "Add an empty panel (default on; --no-panel to skip)",
    },
    cabinet: {
      type: "boolean",
      description: "Add an empty cabinet (default on; --no-cabinet to skip)",
    },
  },
  examples: [
    'fio create "Test flat"',
    'fio create "Flat" --id site_flat --no-cabinet --json',
  ],
  args: { min: 1, max: 1 },
  run: async ({ args, options, target }) => {
    const base = newSite(args[0] ?? "", {
      panel: options["panel"] !== false,
      cabinet: options["cabinet"] !== false,
    })
    const id = stringOption(options, "id")
    const site = await target().repository.save(
      id === null ? base : { ...base, id }
    )
    return { data: site, text: `Created ${site.name} (${site.id})` }
  },
}

export const remove: Command = {
  name: "remove",
  summary: "Delete a site from the target",
  usage: "fio remove <site> [--yes]",
  description: [
    "Deletes the site and its mutation log. In a terminal it asks for --yes; scripts and agents (no TTY) never get a prompt.",
  ],
  options: {
    yes: {
      type: "boolean",
      short: "y",
      description: "Confirm deletion when running in a terminal",
    },
  },
  examples: ["fio remove site_seed --yes", "fio remove last --json"],
  args: { min: 1, max: 1 },
  run: async ({ args, options, target, io }) => {
    const site = await resolveSite(target(), args[0] ?? "")
    if (io.stdinIsTty && !flag(options, "yes")) {
      return {
        data: { removed: false, id: site.id },
        text: `Not removed. Run again with --yes to delete ${site.name} (${site.id}).`,
        exitCode: 1,
      }
    }
    await target().repository.remove(site.id)
    return {
      data: { removed: true, id: site.id },
      text: `Removed ${site.name} (${site.id})`,
    }
  },
}
