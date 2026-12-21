import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

import { conventionalError } from "./checks/conventional.ts"

type Named = {
  readonly label: string
  readonly message: string
}

function isMerging(): boolean {
  try {
    execFileSync("git", ["rev-parse", "-q", "--verify", "MERGE_HEAD"], {
      stdio: "ignore",
    })
    return true
  } catch {
    return false
  }
}

function report(names: readonly Named[]): number {
  let failures = 0
  for (const { label, message } of names) {
    const error = conventionalError(message)
    if (error === null) continue
    failures += 1
    process.stderr.write(`error ${label}\n  ${error}\n`)
  }
  process.stdout.write(
    `${failures > 0 ? "fail" : "pass"}: conventional names: ${String(failures)} of ${String(names.length)} rejected\n`
  )
  return failures > 0 ? 1 : 0
}

function isNamed(entry: unknown): entry is Named {
  return (
    typeof entry === "object" &&
    entry !== null &&
    "label" in entry &&
    "message" in entry &&
    typeof entry.label === "string" &&
    typeof entry.message === "string"
  )
}

function parseNames(input: string): Named[] {
  const parsed: unknown = JSON.parse(input)
  if (!Array.isArray(parsed) || !parsed.every((entry) => isNamed(entry))) {
    throw new TypeError("expected a JSON array of { label, message } strings")
  }
  return parsed
}

function run(args: readonly string[]): number {
  const [mode, file] = args
  if (mode === "commit-msg" && typeof file === "string") {
    if (isMerging()) return 0
    return report([
      { label: "commit message", message: readFileSync(file, "utf8") },
    ])
  }
  if (mode === "check") return report(parseNames(readFileSync(0, "utf8")))
  process.stderr.write(
    "usage: names.ts commit-msg <file> | check < names.json\n"
  )
  return 2
}

process.exitCode = run(process.argv.slice(2))
