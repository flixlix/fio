import { findComments } from "./comments.ts"
import type { Syntax } from "./comments.ts"
import type { Finding, RepoFile } from "./types.ts"

const advice =
  "Code comments are not allowed in fio. Delete it: name things so the code explains itself, and put the why in the commit message or PR description."

function syntaxOf(path: string): Syntax | null {
  if (path.endsWith(".css")) {
    return "css"
  }
  if (/\.jsonc?$/u.test(path)) {
    return "json"
  }
  return path.endsWith(".swift") ? "swift" : null
}

export function checkSourceComments(files: readonly RepoFile[]): Finding[] {
  return files.flatMap((file) => {
    const syntax = syntaxOf(file.path)
    if (syntax === null) {
      return []
    }
    return findComments(file.read().toString("utf8"), syntax).map((hit) => ({
      file: file.path,
      line: hit.line,
      message: advice,
    }))
  })
}
