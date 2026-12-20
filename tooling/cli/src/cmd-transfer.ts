import { writeFile } from "node:fs/promises"
import path from "node:path"

import { createSeedSite, exportSite, importSite } from "@workspace/core"
import type { Site } from "@workspace/core"

import { resolveSite, stringOption } from "./command"
import type { Command, CommandContext } from "./command"
import { readInput } from "./io"
import { loadScenario } from "./scenario"
import { localStorageSnapshot } from "./storage"

async function seedSource(context: CommandContext): Promise<Site> {
  const scenario = stringOption(context.options, "scenario")
  const site =
    scenario === null
      ? createSeedSite()
      : loadScenario(await readInput(context.io, scenario))
  const id = stringOption(context.options, "id")
  const name = stringOption(context.options, "name")
  return {
    ...site,
    ...(id === null ? {} : { id }),
    ...(name === null ? {} : { name }),
  }
}

export const seed: Command = {
  name: "seed",
  summary: "Save the example site, or a site built from a scenario file",
  usage: "fio seed [--scenario <file|->] [--id <id>] [--name <name>]",
  description: [
    'Without --scenario it saves core\'s seed site (id site_seed, "Lindenweg 12": 3 floors, 14 rooms, 2 RCDs, 19 breakers, 14 of 24 ports in use).',
    "A scenario is JSON or YAML that describes floors, panels and cabinets by name; see `fio schema scenario` and tooling/cli/scenarios/.",
    "Ids in scenarios are derived from names (room_kitchen, mod_f1), so seeding the same scenario twice gives the same ids. Seeding an existing id overwrites it.",
  ],
  options: {
    scenario: {
      type: "string",
      value: "file|-",
      description: "Scenario file (JSON or YAML), or - for stdin",
    },
    id: { type: "string", value: "id", description: "Override the site id" },
    name: {
      type: "string",
      value: "name",
      description: "Override the site name",
    },
  },
  examples: [
    "fio seed",
    "fio seed --scenario tooling/cli/scenarios/small-flat.yaml",
    "cat flat.json | fio seed --scenario - --json",
  ],
  args: { min: 0, max: 0 },
  run: async (context) => {
    const site = await context
      .target()
      .repository.save(await seedSource(context))
    return {
      data: site,
      text: `Seeded ${site.name} (${site.id}) v${String(site.version)}`,
    }
  },
}

export const importCommand: Command = {
  name: "import",
  summary:
    "Import a site from a fio export, a bare site document or a prototype export",
  usage: "fio import <file|->",
  description: [
    "Reads the file (or stdin with -), validates it with core importSite and saves it, keeping its id.",
  ],
  examples: [
    "fio import backup.json",
    "fio export site_seed | fio import - --target file:/tmp/other",
  ],
  args: { min: 1, max: 1 },
  run: async ({ args, io, target }) => {
    const site = await target().repository.save(
      importSite(await readInput(io, args[0] ?? "-"))
    )
    return {
      data: site,
      text: `Imported ${site.name} (${site.id}) v${String(site.version)}`,
    }
  },
}

export const exportCommand: Command = {
  name: "export",
  summary: 'Export a site as { format: "fio.site", site }',
  usage: "fio export <site> [--out <file>]",
  description: [
    "Without --out the export goes to stdout as-is (pipeable into `fio import -`). With --json, data is the export object.",
  ],
  options: {
    out: {
      type: "string",
      value: "file",
      description: "Write the export to this file",
    },
  },
  examples: [
    "fio export site_seed > seed.json",
    "fio export last --out /tmp/site.json",
  ],
  args: { min: 1, max: 1 },
  run: async ({ args, options, io, target }) => {
    const site = await resolveSite(target(), args[0] ?? "")
    const text = exportSite(site)
    const out = stringOption(options, "out")
    if (out === null) return { data: JSON.parse(text), text }
    const file = path.resolve(io.cwd, out)
    await writeFile(file, `${text}\n`)
    return { data: { file, id: site.id }, text: `Wrote ${file}` }
  },
}

export const storage: Command = {
  name: "storage",
  summary:
    "Print the browser localStorage entries that load sites into the web app",
  usage: "fio storage <site...> [--prefix <prefix>]",
  description: [
    "Prints a JSON object of localStorage key → value, written by core's localStorage repository (the one apps/web uses).",
    "Set each entry in the browser before the app loads (Playwright addInitScript) and the sites appear in the app.",
    "Use `all` to include every site in the target. The output is always JSON.",
  ],
  options: {
    prefix: {
      type: "string",
      value: "prefix",
      description: "Key prefix (default fio)",
    },
  },
  examples: ["fio storage site_seed", "fio storage all > storage.json"],
  args: { min: 1, max: Number.POSITIVE_INFINITY },
  run: async ({ args, options, target }) => {
    const opened = target()
    const listed = await opened.repository.list()
    const refs = args.includes("all") ? listed.map((s) => s.id) : args
    const sites = await Promise.all(
      refs.map(async (ref) => {
        const site = await resolveSite(opened, ref)
        return site
      })
    )
    const snapshot = await localStorageSnapshot(
      sites,
      stringOption(options, "prefix") ?? "fio"
    )
    return { data: snapshot, text: JSON.stringify(snapshot, null, 2) }
  },
}
