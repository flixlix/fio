const conventionalTypes = [
  "feat",
  "fix",
  "perf",
  "refactor",
  "style",
  "test",
  "docs",
  "build",
  "ci",
  "chore",
  "revert",
] as const

const maxHeaderLength = 100

const header =
  /^(?<type>[a-z]+)(?:\((?<scope>[\w./-]+)\))?!?: (?<subject>\S.*)$/u

const example = "feat(editor): add breaker search"

export function headerOf(message: string): string {
  return (
    message
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line !== "" && !line.startsWith("#")) ?? ""
  )
}

export function conventionalError(text: string): string | null {
  const line = headerOf(text)
  if (line === "") return "is empty"
  if (line.length > maxHeaderLength) {
    return `is ${String(line.length)} characters; keep it under ${String(maxHeaderLength + 1)}`
  }
  const type = header.exec(line)?.groups?.["type"]
  if (typeof type !== "string") {
    return `"${line}" is not "type(scope): subject", e.g. "${example}"`
  }
  if (!conventionalTypes.some((known) => known === type)) {
    return `"${type}" is not one of ${conventionalTypes.join(", ")}`
  }
  return null
}
