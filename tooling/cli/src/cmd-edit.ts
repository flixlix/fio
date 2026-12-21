import { randomUUID } from "node:crypto"

import {
  OpError,
  applyOps,
  createMockAiEditor,
  opsSchema,
  siteStats,
} from "@workspace/core"
import type { Op, Site } from "@workspace/core"

import { flag, resolveSite, restText, stringOption } from "./command"
import type { Command, CommandContext, CommandResult } from "./command"
import { exitCodes, invalid, usageError } from "./errors"
import { readInput } from "./io"
import type { Target } from "./target"

async function opsText(context: CommandContext): Promise<string> {
  const file = stringOption(context.options, "file")
  const [, inline] = context.args
  const fromStdin =
    inline === "-" || (typeof inline !== "string" && !context.io.stdinIsTty)
  if (file === null && !fromStdin && typeof inline !== "string") {
    throw usageError("No ops given.", [
      "Pass ops as a JSON argument, with --file, or on stdin.",
    ])
  }
  const text =
    file === null && !fromStdin
      ? inline
      : await readInput(context.io, file ?? "-")
  return text ?? ""
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch (error) {
    throw invalid("Ops are not valid JSON.", [String(error)])
  }
}

export function parseOps(text: string): Op[] {
  const value = parseJson(text)
  const result = opsSchema.safeParse(Array.isArray(value) ? value : [value])
  if (result.success) return result.data
  throw invalid(
    "Ops do not match opsSchema. Run `fio schema ops` for the format.",
    result.error.issues.map((i) => `${i.path.join(".") || "ops"}: ${i.message}`)
  )
}

function dryRun(site: Site, ops: Op[]): CommandResult {
  try {
    const next = applyOps(site, ops)
    return {
      data: {
        dryRun: true,
        applied: ops.length,
        site: next,
        stats: siteStats(next),
      },
      text: `Dry run: ${String(ops.length)} op(s) apply cleanly to ${site.name}. Nothing was saved.`,
    }
  } catch (error) {
    if (!(error instanceof OpError)) throw error
    return {
      data: { dryRun: true, conflict: { error: error.message } },
      text: `Dry run: the ops do not apply: ${error.message}`,
      exitCode: exitCodes.conflict,
    }
  }
}

type Write = {
  target: Target
  site: Site
  ops: Op[]
  options: CommandContext["options"]
}

async function write({
  target,
  site,
  ops,
  options,
}: Write): Promise<CommandResult> {
  const base = stringOption(options, "base-version")
  const result = await target.repository.applyOps(site.id, {
    baseVersion: base === null ? site.version : Number(base),
    ops,
    clientMutationId: stringOption(options, "mutation-id") ?? randomUUID(),
  })
  if ("conflict" in result) {
    return {
      data: {
        conflict: {
          version: result.conflict.version,
          error: result.conflict.error,
        },
      },
      text: `Conflict at version ${String(result.conflict.version)}: ${result.conflict.error}`,
      exitCode: exitCodes.conflict,
    }
  }
  return {
    data: { applied: ops.length, version: result.version, site: result.site },
    text: `Applied ${String(ops.length)} op(s) to ${site.name}: v${String(site.version)} → v${String(result.version)} (${ops.map((o) => o.type).join(", ")})`,
  }
}

export const apply: Command = {
  name: "apply",
  summary: "Apply ops (validated with core opsSchema) to a site",
  usage:
    "fio apply <site> [<ops-json> | -] [--file <file>] [--dry-run] [--base-version <n>] [--mutation-id <id>]",
  description: [
    "Ops are a JSON array of Op objects (a single object is accepted too). They come from the argument, from --file, or from stdin (`-`, or when stdin is piped).",
    "Writes go through SiteRepository.applyOps: ops apply to the latest version; a repeated --mutation-id is ignored; an op that no longer fits returns a conflict (exit 5).",
    "Run `fio schema ops` for every op type and its fields.",
  ],
  options: {
    file: {
      type: "string",
      value: "file",
      description: "Read ops from this file",
    },
    "dry-run": {
      type: "boolean",
      description: "Apply in memory and report, without saving",
    },
    "base-version": {
      type: "string",
      value: "n",
      description: "Version the ops were made against (default: current)",
    },
    "mutation-id": {
      type: "string",
      value: "id",
      description: "Idempotency key (default: random)",
    },
  },
  examples: [
    `fio apply site_seed '{"type":"site.rename","name":"Home"}'`,
    `fio apply site_seed '[{"type":"switch.update","panelId":"panel_main","switchId":"mod_f7","patch":{"label":"Kitchen"}}]'`,
    "cat ops.json | fio apply last --dry-run --json",
  ],
  args: { min: 1, max: 2 },
  run: async (context) => {
    const target = context.target()
    const site = await resolveSite(target, context.args[0] ?? "")
    const ops = parseOps(await opsText(context))
    if (flag(context.options, "dry-run")) return dryRun(site, ops)
    return write({ target, site, ops, options: context.options })
  },
}

export const propose: Command = {
  name: "propose",
  summary:
    "Turn a sentence into ops with the mock AI editor (and optionally apply them)",
  usage: "fio propose <site> <text...> [--apply]",
  description: [
    "Runs core createMockAiEditor().propose and prints { ops, changes, notes }.",
    'It understands sentences like "F7 is the kitchen sockets and the dishwasher, behind FI1" or "Port 3 living room ceiling, PoE access point".',
  ],
  options: {
    apply: { type: "boolean", description: "Apply the proposed ops" },
  },
  examples: [
    `fio propose site_seed "Port 20 office desk, PoE phone"`,
    `fio propose last "F7 is the dishwasher" --apply --json`,
  ],
  args: { min: 2, max: Number.POSITIVE_INFINITY },
  run: async (context) => {
    const target = context.target()
    const site = await resolveSite(target, context.args[0] ?? "")
    const proposal = await createMockAiEditor().propose({
      site,
      text: restText(context.args, 1),
    })
    const text =
      [...proposal.changes, ...proposal.notes.map((n) => `note: ${n}`)].join(
        "\n"
      ) || "No changes proposed."
    if (!flag(context.options, "apply") || proposal.ops.length === 0) {
      return { data: proposal, text }
    }
    const written = await write({
      target,
      site,
      ops: proposal.ops,
      options: context.options,
    })
    return {
      ...written,
      data: { proposal, result: written.data },
      text: `${text}\n${written.text}`,
    }
  },
}
