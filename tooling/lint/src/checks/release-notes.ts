const sections = new Map([
  ["Major Changes", "Breaking changes"],
  ["Minor Changes", "New"],
  ["Patch Changes", "Fixes and polish"],
])

const title = "# What's new in fio"
const versionHeading = /^## (?<version>\d+\.\d+\.\d+)$/u
const sectionHeading = /^### (?<name>.+)$/u

function renameSection(line: string): string {
  const name = sectionHeading.exec(line)?.groups?.["name"] ?? ""
  const renamed = sections.get(name)
  return typeof renamed === "string" ? `### ${renamed}` : line
}

export function readableChangelog(text: string, date: string): string {
  let dated = false
  return text
    .split("\n")
    .map((line, index) => {
      if (index === 0 && line.startsWith("# ")) return title
      const version = versionHeading.exec(line)?.groups?.["version"]
      if (typeof version === "string" && !dated) {
        dated = true
        return `## ${version} · ${date}`
      }
      return renameSection(line)
    })
    .join("\n")
}
