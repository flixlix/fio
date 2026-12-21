import { parseArgs } from "node:util"

import { ImportError, OpError, SiteNotFoundError } from "@workspace/core"

import type {
  Command,
  CommandContext,
  CommandResult,
  OptionSpec,
} from "./command"
import { commands } from "./commands"
import { CliError, exitCodes, usageError } from "./errors"
import { commandHelp, globalOptions, mainHelp } from "./help"
import type { Io } from "./io"
import { openTarget } from "./target"
import type { Target } from "./target"

type Parsed = { values: CommandContext["options"]; positionals: string[] }

const valueOptions = new Set(
  Object.entries(globalOptions)
    .filter(([, spec]) => spec.type === "string")
    .map(([name]) => `--${name}`)
)

function commandIndex(argv: readonly string[]) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? ""
    if (valueOptions.has(arg)) i += 1
    else if (!arg.startsWith("-")) return i
  }
  return -1
}

function parseConfig(options: Record<string, OptionSpec>) {
  return Object.fromEntries(
    Object.entries(options).map(([name, spec]) => [
      name,
      typeof spec.short === "string"
        ? { type: spec.type, short: spec.short }
        : { type: spec.type },
    ])
  )
}

function parse(args: string[], command: Command | null): Parsed {
  try {
    return parseArgs({
      args,
      options: parseConfig({ ...globalOptions, ...command?.options }),
      allowPositionals: true,
      allowNegative: true,
      strict: true,
    })
  } catch (error) {
    throw usageError(error instanceof Error ? error.message : String(error), [
      command ? `Run \`fio ${command.name} --help\`.` : "Run `fio --help`.",
    ])
  }
}

function toCliError(error: unknown): CliError {
  if (error instanceof CliError) return error
  if (error instanceof ImportError) {
    return new CliError("invalid", error.message, error.details)
  }
  if (error instanceof SiteNotFoundError) {
    return new CliError("notFound", error.message)
  }
  if (error instanceof OpError) return new CliError("conflict", error.message)
  return new CliError(
    "failed",
    error instanceof Error ? error.message : String(error)
  )
}

function clock(parsed: Parsed, io: Io) {
  const value = parsed.values["now"] ?? io.env["FIO_NOW"]
  if (typeof value !== "string") return {}
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw usageError(`--now "${value}" is not a date`)
  }
  return { now: () => date }
}

function checkArity(command: Command, count: number) {
  const { min, max } = command.args
  if (count >= min && count <= max) return
  throw usageError(
    `${command.name} takes ${min === max ? String(min) : `${String(min)} or more`} argument(s), got ${String(count)}`,
    [`Usage: ${command.usage}`]
  )
}

async function execute(
  command: Command,
  parsed: Parsed,
  io: Io
): Promise<CommandResult> {
  checkArity(command, parsed.positionals.length)
  let target: Target | null = null
  const spec = parsed.values["target"]
  const context: CommandContext = {
    args: parsed.positionals,
    options: parsed.values,
    io,
    target: () => {
      target ??= openTarget(typeof spec === "string" ? spec : null, {
        cwd: io.cwd,
        env: io.env,
        ...clock(parsed, io),
      })
      return target
    },
  }
  const result = await command.run(context)
  return result
}

type Run = { name: string; json: boolean; io: Io }

function report(run: Run, result: CommandResult) {
  const exitCode = result.exitCode ?? exitCodes.ok
  if (run.json) {
    run.io.stdout(
      `${JSON.stringify({ ok: exitCode === 0, command: run.name, exitCode, data: result.data }, null, 2)}\n`
    )
  } else if (result.text !== "") {
    run.io.stdout(`${result.text}\n`)
  }
  return exitCode
}

function fail(run: Run, error: CliError) {
  const body = {
    code: error.code,
    message: error.message,
    details: error.details,
  }
  if (run.json) {
    run.io.stdout(
      `${JSON.stringify({ ok: false, command: run.name, exitCode: error.exitCode, error: body }, null, 2)}\n`
    )
  } else {
    run.io.stderr(
      `fio ${run.name}: ${error.message}\n${error.details.map((d) => `  ${d}\n`).join("")}`
    )
  }
  return error.exitCode
}

function requireCommand(name: string) {
  const command = commands.find((c) => c.name === name)
  if (!command) {
    throw usageError(`Unknown command "${name}"`, [
      "Run `fio --help` for the list.",
    ])
  }
  return command
}

function helpText(command: Command | null, parsed: Parsed) {
  if (command) return commandHelp(command)
  const [topic] = parsed.positionals
  return typeof topic === "string"
    ? commandHelp(requireCommand(topic))
    : mainHelp()
}

export async function main(argv: readonly string[], io: Io): Promise<number> {
  const at = commandIndex(argv)
  const name = at === -1 ? "help" : (argv[at] ?? "help")
  const rest = argv.filter((_, i) => i !== at)
  const run: Run = { name, json: rest.includes("--json"), io }
  try {
    const command = name === "help" ? null : requireCommand(name)
    const parsed = parse(rest, command)
    if (!command || parsed.values["help"] === true) {
      const text = helpText(command, parsed)
      return report(run, { data: { help: text }, text })
    }
    return report(run, await execute(command, parsed, io))
  } catch (error) {
    return fail(run, toCliError(error))
  }
}
