import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

import { checkChangesets } from "./checks/changesets.ts"
import { checkRepoFiles } from "./checks/repo-files.ts"
import { checkSourceComments } from "./checks/source-comments.ts"
import { checkTsconfigs } from "./checks/tsconfig.ts"
import type { Finding, RepoFile } from "./checks/types.ts"

const maxBufferBytes = 67_108_864

function repoFiles(): RepoFile[] {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim()
  return execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: root, encoding: "utf8", maxBuffer: maxBufferBytes }
  )
    .split("\0")
    .filter((file) => file !== "" && existsSync(path.join(root, file)))
    .map((file) => ({
      path: file,
      read: () => readFileSync(path.join(root, file)),
    }))
}

function format(label: string, finding: Finding): string {
  const where =
    typeof finding.line === "number"
      ? `${finding.file}:${String(finding.line)}`
      : finding.file
  return `${label} ${where}\n  ${finding.message}\n`
}

function run(): number {
  const files = repoFiles()
  const errors = [
    ...checkSourceComments(files),
    ...checkTsconfigs(files),
    ...checkChangesets(files),
  ]
  const warnings = checkRepoFiles(files)
  for (const finding of warnings) {
    process.stderr.write(format("warning", finding))
  }
  for (const finding of errors) {
    process.stderr.write(format("error", finding))
  }
  const failed = errors.length > 0
  process.stdout.write(
    `${failed ? "fail" : "pass"}: fio guards: ${String(errors.length)} error(s), ${String(warnings.length)} warning(s) in ${String(files.length)} files\n`
  )
  return failed ? 1 : 0
}

process.exitCode = run()
