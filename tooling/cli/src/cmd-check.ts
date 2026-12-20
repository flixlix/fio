import {
  ImportError,
  importSite,
  opsSchema,
  siteIssues,
  siteSchema,
} from "@workspace/core"
import type { Site } from "@workspace/core"
import { z } from "zod"

import { flag, resolveSite, stringOption } from "./command"
import type { Command, CommandContext } from "./command"
import { exitCodes, invalid, usageError } from "./errors"
import { readInput } from "./io"
import { issueCounts, issueLines } from "./render"
import { scenarioSchema } from "./scenario-schema"

async function siteFor(context: CommandContext): Promise<Site> {
  const file = stringOption(context.options, "file")
  if (file === null) {
    const [ref] = context.args
    if (typeof ref !== "string") {
      throw usageError("Pass a site or --file <file>.")
    }
    return resolveSite(context.target(), ref)
  }
  try {
    return importSite(await readInput(context.io, file))
  } catch (error) {
    if (error instanceof ImportError) {
      throw invalid(error.message, error.details)
    }
    throw error
  }
}

export const validate: Command = {
  name: "validate",
  summary: "Check a site for problems (core siteIssues) and report them",
  usage: "fio validate [<site>] [--file <file|->] [--strict]",
  description: [
    "Checks a stored site, or a file (fio export, bare site or prototype export) without saving it.",
    "Errors: duplicate codes or ids, RCD links to missing RCDs, points or ports in deleted rooms, duplicate or out-of-range ports.",
    "Warnings: breakers without points or label, row overflow, ports with a device but no room.",
    "Exits 1 when there are errors (or warnings with --strict), 4 when the file is not a valid site.",
  ],
  options: {
    file: {
      type: "string",
      value: "file|-",
      description: "Validate a file instead of a stored site",
    },
    strict: { type: "boolean", description: "Fail on warnings too" },
  },
  examples: [
    "fio validate site_seed",
    "fio validate --file export.json --json",
    "fio validate last --strict",
  ],
  args: { min: 0, max: 1 },
  run: async (context) => {
    const site = await siteFor(context)
    const issues = siteIssues(site)
    const counts = issueCounts(issues)
    const failed =
      counts.errors > 0 ||
      (flag(context.options, "strict") && counts.warnings > 0)
    return {
      data: { site: site.id, valid: !failed, ...counts, issues },
      text: [
        ...issueLines(issues),
        `${site.name}: ${String(counts.errors)} error(s), ${String(counts.warnings)} warning(s)`,
      ].join("\n"),
      exitCode: failed ? exitCodes.failed : 0,
    }
  },
}

const schemas = {
  ops: opsSchema,
  site: siteSchema,
  scenario: scenarioSchema,
} as const

type SchemaName = keyof typeof schemas

function isSchemaName(name: string): name is SchemaName {
  return Object.hasOwn(schemas, name)
}

const variantSchema = z.object({
  properties: z.record(
    z.string(),
    z.object({ const: z.string().optional() }).loose()
  ),
  required: z.array(z.string()).default([]),
})

const opsListSchema = z.object({
  items: z.object({
    oneOf: z.array(variantSchema).optional(),
    anyOf: z.array(variantSchema).optional(),
  }),
})

function opLines(json: unknown) {
  const { items } = opsListSchema.parse(json)
  return (items.oneOf ?? items.anyOf ?? []).map((variant) => {
    const { type, ...fields } = variant.properties
    const names = Object.keys(fields).map((key) =>
      variant.required.includes(key) ? key : `${key}?`
    )
    return `${type?.const ?? "?"}: ${names.join(", ")}`
  })
}

export const schema: Command = {
  name: "schema",
  summary: "Print the JSON Schema of ops, sites or scenarios",
  usage: "fio schema <ops|site|scenario>",
  description: [
    "JSON Schema generated from the zod schemas the CLI validates with. `fio schema ops` without --json lists each op type and its fields (? marks optional).",
  ],
  examples: ["fio schema ops", "fio schema scenario --json"],
  args: { min: 1, max: 1 },
  run: async ({ args }) => {
    await Promise.resolve()
    const name = args[0] ?? ""
    if (!isSchemaName(name)) {
      throw usageError(`Unknown schema "${name}"`, [
        "Use ops, site or scenario.",
      ])
    }
    const json = z.toJSONSchema(schemas[name], {
      io: "input",
      unrepresentable: "any",
    })
    const text =
      name === "ops" ? opLines(json).join("\n") : JSON.stringify(json, null, 2)
    return { data: json, text }
  },
}
