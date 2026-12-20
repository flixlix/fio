import type { Site } from "@workspace/core"

import { notFound } from "./errors"
import type { Io } from "./io"
import type { Target } from "./target"

export type OptionSpec = {
  type: "string" | "boolean"
  description: string
  value?: string
  short?: string
}

export type OptionValues = Readonly<
  Record<string, string | boolean | undefined>
>

export type CommandContext = {
  args: string[]
  options: OptionValues
  io: Io
  target: () => Target
}

export type CommandResult = {
  data: unknown
  text: string
  exitCode?: number
}

export type Command = {
  name: string
  summary: string
  usage: string
  description: string[]
  options?: Record<string, OptionSpec>
  examples: string[]
  args: { min: number; max: number }
  run: (context: CommandContext) => Promise<CommandResult>
}

export function stringOption(options: OptionValues, name: string) {
  const value = options[name]
  return typeof value === "string" ? value : null
}

export function flag(options: OptionValues, name: string) {
  return options[name] === true
}

export function restText(args: readonly string[], from: number) {
  return args.slice(from).join(" ").trim()
}

const latest = new Set(["last", "latest"])

export async function resolveSite(target: Target, ref: string): Promise<Site> {
  const { repository } = target
  const sites = await repository.list()
  const wanted = ref.trim().toLowerCase()
  const match = latest.has(wanted)
    ? sites[0]
    : (sites.find((s) => s.id === ref) ??
      sites.find((s) => s.name.toLowerCase() === wanted))
  const site = match
    ? await repository.get(match.id)
    : await repository.get(ref)
  if (site) return site
  throw notFound(`No site "${ref}" in ${target.location}`, [
    sites.length === 0
      ? "The target has no sites. Create one with `fio seed` or `fio create`."
      : `Known sites: ${sites.map((s) => `${s.id} (${s.name})`).join(", ")}`,
  ])
}
