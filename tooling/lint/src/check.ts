import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

import { checkRepoFiles } from "./checks/repo-files.ts"
import { checkSourceComments } from "./checks/source-comments.ts"
import { checkTsconfigs } from "./checks/tsconfig.ts"
import type { Finding, RepoFile } from "./checks/types.ts"

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], {
  encoding: "utf8",
}).trim()

const files: RepoFile[] = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
)
  .split("\0")
  .filter((path) => path && existsSync(join(root, path)))
  .map((path) => ({ path, read: () => readFileSync(join(root, path)) }))

const errors = [...checkSourceComments(files), ...checkTsconfigs(files)]
const warnings = checkRepoFiles(files)

const print = (label: string, findings: Finding[]) => {
  for (const finding of findings) {
    const where = finding.line
      ? `${finding.file}:${finding.line}`
      : finding.file
    process.stderr.write(`${label} ${where}\n  ${finding.message}\n`)
  }
}

print("warning", warnings)
print("error", errors)

const summary = `fio guards: ${errors.length} error(s), ${warnings.length} warning(s) in ${files.length} files`
process.stdout.write(`${errors.length ? "fail" : "pass"}: ${summary}\n`)
process.exitCode = errors.length ? 1 : 0
