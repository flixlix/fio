import { splitOverrides } from "./changeset-overrides.ts"
import type { Finding, RepoFile } from "./types.ts"

type Rule = readonly [RegExp, string]

type Changeset = {
  readonly overrideErrors: readonly string[]
  readonly releases: readonly (readonly [string, string])[]
  readonly summary: string
  readonly details: string
}

const versionedPackages = new Set(["web"])
const bumps = new Set(["patch", "minor", "major"])
const maxSummaryLength = 100
const minSummaryWords = 3
const changesetFile = /^\.changeset\/(?!README\.md$)[^/]+\.md$/u
const frontmatter = /^---\n(?<head>[\s\S]*?)\n?---\n?(?<body>[\s\S]*)$/u
const release = /^\s*["']?(?<name>[^"':]+)["']?\s*:\s*(?<bump>\S+)\s*$/u

const internalWords = [
  "api",
  "bump",
  "bumped",
  "ci",
  "codebase",
  "commit",
  "component",
  "components",
  "database",
  "db",
  "dependency",
  "dependencies",
  "endpoint",
  "endpoints",
  "function",
  "functions",
  "hook",
  "hooks",
  "lint",
  "migration",
  "migrations",
  "package",
  "packages",
  "pr",
  "prop",
  "props",
  "queries",
  "query",
  "react",
  "refactor",
  "refactored",
  "refactors",
  "schema",
  "test",
  "tests",
  "typescript",
  "util",
  "utils",
  "workspace",
]

const vagueWords = [
  "bug",
  "bugs",
  "cleanup",
  "improvements",
  "issue",
  "issues",
  "misc",
  "miscellaneous",
  "stuff",
  "tweaks",
  "various",
]

function wordRule(words: readonly string[]): RegExp {
  return new RegExp(String.raw`\b(?:${words.join("|")})\b`, "iu")
}

const summaryRules: readonly Rule[] = [
  [
    /`/u,
    "No code in a changeset. Say what changes for the person using fio, not which code changed.",
  ],
  [
    /\b[a-z]+[A-Z]\w*\b|\b\w+_\w+\b|\w\(\)/u,
    "Looks like a code name. Describe what people see in fio instead.",
  ],
  [
    /\w\/\w|\.(?:tsx?|jsx?|json|css|swift|sql|md)\b/u,
    "Looks like a file path. Describe what people see in fio instead.",
  ],
  [
    wordRule(internalWords),
    "Uses a developer word. Write what changes on screen, in the words someone labelling a panel would use (site, panel, breaker, label, share link).",
  ],
  [
    wordRule(vagueWords),
    "Too vague for a changelog. Say what people noticed before and what they see now.",
  ],
  [/^[^\p{Lu}]/u, "Start with a capital letter, like a sentence."],
  [/[^.!?]$/u, "End the sentence with a full stop."],
]

function parse(text: string): Changeset | null {
  const groups = frontmatter.exec(text.replaceAll("\r\n", "\n"))?.groups
  if (!groups) return null
  const { head = "", body = "" } = groups
  const { releaseLines, errors } = splitOverrides(
    head.split("\n").filter((line) => line.trim() !== "")
  )
  const releases = releaseLines.map((line): readonly [string, string] => {
    const parts = release.exec(line)?.groups
    return [parts?.["name"] ?? line.trim(), parts?.["bump"] ?? ""]
  })
  const [summary = "", ...rest] = body.trim().split("\n")
  return {
    overrideErrors: errors,
    releases,
    summary: summary.trim(),
    details: rest.join("\n").trim(),
  }
}

function releaseFindings(changeset: Changeset): string[] {
  return changeset.releases.flatMap(([name, bump]) => {
    if (!versionedPackages.has(name)) {
      return [
        `"${name}" is not versioned. Only ${[...versionedPackages].join(", ")} gets changesets; run "pnpm changeset --empty" for internal changes.`,
      ]
    }
    return bumps.has(bump) ? [] : [`"${bump}" is not patch, minor or major.`]
  })
}

function lengthFindings(changeset: Changeset): string[] {
  const { summary, details, releases } = changeset
  const findings: string[] = []
  if (summary.length > maxSummaryLength) {
    findings.push(
      `Summary is ${String(summary.length)} characters; keep it to ${String(maxSummaryLength)}, one sentence.`
    )
  }
  if (summary.split(/\s+/u).length < minSummaryWords) {
    findings.push("Summary is too short to tell people what changed.")
  }
  const major = releases.some(([, bump]) => bump === "major")
  if (details !== "" && !major) {
    findings.push(
      "Keep it to one line. Only a major change may add lines, to say what people must do differently."
    )
  }
  return findings
}

function summaryFindings(changeset: Changeset): string[] {
  if (changeset.summary === "") {
    return ["Write one sentence that says what people will notice in fio."]
  }
  return [
    ...lengthFindings(changeset),
    ...summaryRules
      .filter(([pattern]) => pattern.test(changeset.summary))
      .map(([, message]) => message),
  ]
}

export function changesetErrors(text: string): string[] {
  const changeset = parse(text)
  if (changeset === null) {
    return ['Missing the "---" front matter that names the package and bump.']
  }
  if (changeset.releases.length === 0) return [...changeset.overrideErrors]
  return [
    ...changeset.overrideErrors,
    ...releaseFindings(changeset),
    ...summaryFindings(changeset),
  ]
}

export function checkChangesets(files: readonly RepoFile[]): Finding[] {
  return files
    .filter((file) => changesetFile.test(file.path))
    .flatMap((file) =>
      changesetErrors(file.read().toString("utf8")).map((message) => ({
        file: file.path,
        message,
      }))
    )
}
