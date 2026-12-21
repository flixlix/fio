import { readFileSync, writeFileSync } from "node:fs"

import { readableChangelog } from "./checks/release-notes.ts"

function run(args: readonly string[]): number {
  const [file] = args
  if (typeof file !== "string") {
    process.stderr.write("usage: release-notes.ts <CHANGELOG.md>\n")
    return 2
  }
  const date = new Date().toISOString().slice(0, 10)
  writeFileSync(file, readableChangelog(readFileSync(file, "utf8"), date))
  return 0
}

process.exitCode = run(process.argv.slice(2))
