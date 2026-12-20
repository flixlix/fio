import path from "node:path"
import { parseArgs } from "node:util"

import { allVariants } from "./capture"
import { changedFiles, mapChanges } from "./changed"
import { findFlows, flows } from "./flows"
import { help } from "./help"
import { root, runSession } from "./session"
import type { SessionOptions } from "./session"
import type { Flow } from "./types"
import { variantName } from "./types"

export type Output = {
  stdout: (text: string) => void
  stderr: (text: string) => void
}

const options = {
  base: { type: "string" },
  flows: { type: "string" },
  variants: { type: "string" },
  url: { type: "string" },
  out: { type: "string" },
  tolerance: { type: "string" },
  build: { type: "boolean" },
  db: { type: "boolean" },
  publish: { type: "boolean" },
  all: { type: "boolean" },
  json: { type: "boolean" },
  help: { type: "boolean", short: "h" },
} as const

type Values = ReturnType<
  typeof parseArgs<{
    options: typeof options
    allowPositionals: true
    allowNegative: true
  }>
>["values"]

function list(value: string | undefined) {
  return typeof value === "string"
    ? value
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s !== "")
    : null
}

function pickVariants(value: string | undefined) {
  const names = list(value)
  if (names === null) return allVariants
  const picked = allVariants.filter((v) => names.includes(variantName(v)))
  if (picked.length !== names.length) {
    throw new Error(
      `Variants are ${allVariants.map((v) => variantName(v)).join(", ")}`
    )
  }
  return picked
}

function sessionOptions(
  values: Values,
  base: string | null,
  picked: SessionOptions["flows"]
): SessionOptions {
  const stamp = new Date().toISOString().replaceAll(/[:.]/gu, "-")
  return {
    flows: picked,
    variants: pickVariants(values.variants),
    base,
    url: values.url ?? null,
    build: values.build !== false,
    db: values.db === true,
    publish: values.publish === true,
    tolerance: Number(values.tolerance ?? "0"),
    out: path.resolve(
      values.out ?? path.join(root, ".fio", "web", "runs", stamp)
    ),
  }
}

async function changedFlows(values: Values, base: string, output: Output) {
  const map = mapChanges(await changedFiles(root, base))
  output.stderr(
    `fio-web: ${String(map.files.length)} changed file(s) → ${map.flows.join(", ") || "no web flows"}\n`
  )
  if (values.all === true) {
    return [
      ...findFlows(map.flows),
      ...flows.filter((f) => !map.flows.includes(f.name)),
    ]
  }
  return findFlows(map.flows)
}

async function selectFlows(command: string, values: Values, output: Output) {
  if (command === "changed") {
    const picked = await changedFlows(
      values,
      values.base ?? "origin/main",
      output
    )
    return picked
  }
  const names = list(values.flows)
  return names === null ? flows : findFlows(names)
}

function flowList() {
  return flows
    .map(
      (f) =>
        `${f.name.padEnd(13)} ${f.summary}${f.variants === "all" ? "" : " [phone-light]"}`
    )
    .join("\n")
}

function withoutDbFlows(
  picked: readonly Flow[],
  values: Values,
  output: Output
) {
  if (values.db === true) return picked
  const skipped = picked.filter((f) => f.needsDb === true)
  if (skipped.length > 0) {
    output.stderr(
      `fio-web: skipping ${skipped.map((f) => f.name).join(", ")} (add --db)\n`
    )
  }
  return picked.filter((f) => f.needsDb !== true)
}

async function execute(command: string, values: Values, output: Output) {
  const picked = withoutDbFlows(
    await selectFlows(command, values, output),
    values,
    output
  )
  if (picked.length === 0) {
    output.stdout("**fio-web: Accept** · no web screens affected\n")
    return 0
  }
  const base = command === "run" ? null : (values.base ?? "origin/main")
  const result = await runSession(sessionOptions(values, base, picked))
  output.stdout(
    values.json === true
      ? `${JSON.stringify(result, null, 2)}\n`
      : `${result.markdown}\n\nReport: ${path.join(result.out, "index.html")}\n`
  )
  return result.verdict.verdict === "Accept" ? 0 : 1
}

const commands = new Set(["run", "compare", "changed"])

export async function main(
  argv: readonly string[],
  output: Output
): Promise<number> {
  try {
    const parsed = parseArgs({
      args: [...argv],
      options,
      allowPositionals: true,
      allowNegative: true,
    })
    const [command = "help"] = parsed.positionals
    if (command === "flows") {
      output.stdout(`${flowList()}\n`)
      return 0
    }
    if (parsed.values.help === true || !commands.has(command)) {
      output.stdout(`${help}\n`)
      return command === "help" || parsed.values.help === true ? 0 : 2
    }
    const code = await execute(command, parsed.values, output)
    return code
  } catch (error) {
    output.stderr(
      `fio-web: ${error instanceof Error ? error.message : String(error)}\n`
    )
    return 2
  }
}
