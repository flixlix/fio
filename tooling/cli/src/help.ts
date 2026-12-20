import { exitCodes } from "./errors"
import type { Command, OptionSpec } from "./command"
import { commands } from "./commands"

export const globalOptions: Record<string, OptionSpec> = {
  json: {
    type: "boolean",
    description:
      "Print one JSON object: { ok, command, exitCode, data } or { ok, command, exitCode, error }",
  },
  target: {
    type: "string",
    value: "spec",
    description:
      "Where sites live: file (default), file:<dir>, memory, or http(s)://host of a running app (env FIO_TARGET)",
  },
  now: {
    type: "string",
    value: "iso",
    description:
      "Fix the clock for writes, e.g. 2026-01-01T00:00:00.000Z (env FIO_NOW)",
  },
  help: {
    type: "boolean",
    short: "h",
    description: "Show help for fio or for a command",
  },
}

function optionLines(options: Record<string, OptionSpec>) {
  return Object.entries(options).map(([name, spec]) => {
    const short = typeof spec.short === "string" ? `-${spec.short}, ` : "    "
    const value = typeof spec.value === "string" ? ` <${spec.value}>` : ""
    return `  ${short}--${name}${value}\n        ${spec.description}`
  })
}

const exitLines = [
  `  ${String(exitCodes.ok)}  ok`,
  `  ${String(exitCodes.failed)}  the command ran but the answer is a failure (validate found errors, remove not confirmed, HTTP error)`,
  `  ${String(exitCodes.usage)}  bad usage: unknown command or option, wrong number of arguments`,
  `  ${String(exitCodes.notFound)}  site, port or search result not found`,
  `  ${String(exitCodes.invalid)}  input is invalid: ops, scenario or site file does not match its schema`,
  `  ${String(exitCodes.conflict)}  ops do not apply to the current site (conflict)`,
  `  ${String(exitCodes.unavailable)}  the target is unreachable (HTTP)`,
]

export function mainHelp() {
  const width = Math.max(...commands.map((c) => c.name.length))
  return [
    "fio: read and change fio sites without a browser, built on @workspace/core.",
    "",
    "Usage: fio <command> [arguments] [--json] [--target <spec>]",
    "       pnpm fio <command> ...   (from the repo root)",
    "",
    "Commands:",
    ...commands.map((c) => `  ${c.name.padEnd(width)}  ${c.summary}`),
    "",
    "Global options:",
    ...optionLines(globalOptions),
    "",
    "Sites are referenced by id, by name (case-insensitive) or as `last` (most recently updated).",
    "The default target is a JSON file store in .fio/state at the repo root (env FIO_STATE_DIR).",
    "Nothing prompts unless stdin is a terminal; output never contains colours.",
    "",
    "Exit codes:",
    ...exitLines,
    "",
    "Typical loop: fio seed → fio apply <site> '<ops>' → fio which <site> \"kitchen sockets\" → fio validate <site>.",
    "Run `fio <command> --help` for details and examples.",
  ].join("\n")
}

export function commandHelp(command: Command) {
  return [
    `${command.summary}.`,
    "",
    `Usage: ${command.usage}`,
    "",
    ...command.description,
    ...(command.options
      ? ["", "Options:", ...optionLines(command.options)]
      : []),
    "",
    "Global options: --json, --target <spec>, --now <iso>, --help (see `fio --help`).",
    "",
    "Examples:",
    ...command.examples.map((e) => `  ${e}`),
  ].join("\n")
}
