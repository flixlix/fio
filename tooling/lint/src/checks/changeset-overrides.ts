type Split = {
  readonly releaseLines: readonly string[]
  readonly errors: readonly string[]
}

const overridesKey = /^_\s*:\s*$/u
const indented = /^\s+/u
const entry = /^\s+(?<key>\w+)\s*:\s*(?<value>.*?)\s*$/u
const listItem = /^\s+-\s*(?<value>\S+)\s*$/u
const login = /^[A-Za-z\d](?:[A-Za-z\d-]{0,38})$/u
const inlineList = /^\[(?<items>.*)\]$/u

const valueRules = new Map<string, readonly [RegExp, string]>([
  ["pr", [/^[1-9]\d*$/u, "pr must be a pull request number, like 56."]],
  [
    "commit",
    [/^[\da-f]{7,40}$/u, "commit must be a commit hash, like 72cc099."],
  ],
])

function authorErrors(values: readonly string[]): string[] {
  if (values.length === 0) return ["author needs a GitHub login."]
  return values
    .filter((value) => !login.test(value))
    .map((value) => `author "${value}" is not a GitHub login.`)
}

function authorValues(value: string, items: readonly string[]): string[] {
  const list = inlineList.exec(value)?.groups?.["items"]
  if (typeof list === "string") {
    return list
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item !== "")
  }
  return value === "" ? [...items] : [value]
}

function entryErrors(key: string, value: string, items: string[]): string[] {
  if (key === "author") return authorErrors(authorValues(value, items))
  const rule = valueRules.get(key)
  if (!rule) {
    return [`"${key}" is not an override. Use pr, commit or author.`]
  }
  return rule[0].test(value.replaceAll(/^["']|["']$/gu, "")) ? [] : [rule[1]]
}

function lineErrors(lines: readonly string[], index: number): string[] {
  const line = lines[index] ?? ""
  const parts = entry.exec(line)?.groups
  if (!parts) {
    return listItem.test(line) ? [] : [`Can't read "${line.trim()}".`]
  }
  const items = lines
    .slice(index + 1)
    .map((next) => listItem.exec(next)?.groups?.["value"])
    .filter((value) => typeof value === "string")
  return entryErrors(parts["key"] ?? "", parts["value"] ?? "", items)
}

function overrideErrors(lines: readonly string[]): string[] {
  return lines.flatMap((_line, index) => lineErrors(lines, index))
}

export function splitOverrides(lines: readonly string[]): Split {
  const start = lines.findIndex((line) => overridesKey.test(line))
  if (start === -1) return { releaseLines: lines, errors: [] }
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => !indented.test(line))
  const block = end === -1 ? rest : rest.slice(0, end)
  const after = end === -1 ? [] : rest.slice(end)
  return {
    releaseLines: [...lines.slice(0, start), ...after],
    errors: overrideErrors(block).map((error) => `Override ${error}`),
  }
}
