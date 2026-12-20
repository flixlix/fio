import { findComments } from "./comments.ts"
import type { Syntax } from "./comments.ts"
import type { Finding, RepoFile } from "./types.ts"

const syntaxOf = (path: string): Syntax | null => {
  if (path.endsWith(".css")) return "css"
  if (/\.jsonc?$/.test(path)) return "json"
  if (path.endsWith(".swift")) return "swift"
  return null
}

const advice =
  "Code comments are not allowed in fio. Delete it: name things so the code explains itself, and put the why in the commit message or PR description."

export function checkSourceComments(files: RepoFile[]): Finding[] {
  const findings: Finding[] = []
  for (const file of files) {
    const syntax = syntaxOf(file.path)
    if (!syntax) continue
    for (const hit of findComments(file.read().toString("utf8"), syntax)) {
      findings.push({ file: file.path, line: hit.line, message: advice })
    }
  }
  return findings
}
