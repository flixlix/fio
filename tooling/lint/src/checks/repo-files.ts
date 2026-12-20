import { createHash } from "node:crypto"
import path from "node:path"

import { objectField, parseJsonObject } from "./json.ts"
import type { Finding, RepoFile } from "./types.ts"

type Rule = readonly [RegExp, string]

type Context = {
  readonly brandHashes: ReadonlyMap<string, { hash: string; path: string }>
  readonly paths: ReadonlySet<string>
}

const kilobyte = 1024
const maxKilobytes = 300
const binaryProbeBytes = 8000

const forbiddenPaths: readonly Rule[] = [
  [
    /^\.agents\//u,
    "Agent skills stay out of git. Remove .agents/ from the index (git rm -r --cached .agents).",
  ],
  [
    /^\.claude\/(?!skills\/pr\/)/u,
    "Agent settings stay out of git. Remove .claude/ from the index (git rm -r --cached .claude).",
  ],
  [
    /(?:^|\/)skills-lock\.json$/u,
    "skills-lock.json stays out of git. Remove it from the index.",
  ],
  [
    /(?:^|\/)\.env(?:\.(?!example$)[\w.-]+)?$/u,
    "Env files hold secrets. Remove it from the index and keep it local; commit a .env.example instead.",
  ],
  [
    /satoshi/iu,
    "Satoshi's licence doesn't allow committing it. Use Geist (OFL) instead.",
  ],
]

const secretPatterns: readonly Rule[] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/u, "private key"],
  [/\bAKIA[0-9A-Z]{16}\b/u, "AWS access key"],
  [/\bgh[opsru]_[A-Za-z0-9]{36,}\b/u, "GitHub token"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/u, "Slack token"],
  [/\bsk-(?:ant-|proj-)?[\w-]{24,}\b/u, "API secret key"],
  [/\bAIza[\w-]{35}\b/u, "Google API key"],
]

const swiftRules: readonly Rule[] = [
  [/\btry!/u, "Avoid try!. Use do/catch or try? and handle the failure."],
  [
    /[\w)\]]\s+as!\s/u,
    "Avoid as!. Use as? with a guard so a bad value can't crash the app.",
  ],
  [
    /(?:^|[^\w.])print\(/u,
    "Remove print(). Use Logger from os if the message must stay.",
  ],
  [
    /\b(?:fatalError|preconditionFailure)\(/u,
    "Avoid crashing on purpose. Return an error or a fallback.",
  ],
  [
    /\b(?:UI|NS)?Color\((?:white|red|hue):/u,
    "Raw colour. Use a named colour from the asset catalog or the app's theme.",
  ],
]

const fontFile = /\.(?:ttf|otf|woff2?|eot)$/iu
const allowedFont = /^Geist(?:Mono)?[-\w]*\.(?:ttf|otf|woff2?)$/u
const brandAsset = /^packages\/brand\/.+\.(?:png|svg|ico|jpg|webp)$/u
const unpinnedRange = /^(?:latest|next|\*|x|)$/u
const dependencyFields = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const

function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex")
}

function isText(data: Buffer): boolean {
  return !data.subarray(0, binaryProbeBytes).includes(0)
}

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length
}

function forbiddenPathFindings(file: RepoFile): Finding[] {
  return forbiddenPaths
    .filter(([pattern]) => pattern.test(file.path))
    .map(([, message]) => ({ file: file.path, message }))
}

function fontFindings(file: RepoFile, context: Context): Finding[] {
  if (!fontFile.test(file.path)) {
    return []
  }
  if (!allowedFont.test(path.posix.basename(file.path))) {
    return [
      {
        file: file.path,
        message:
          "Only Geist fonts (SIL OFL) may be committed. Check the font's licence, or load it from a package instead.",
      },
    ]
  }
  const licence = `${path.posix.dirname(file.path)}/OFL.txt`
  return context.paths.has(licence)
    ? []
    : [
        {
          file: file.path,
          message:
            "Geist is OFL-licensed: commit OFL.txt next to the font files.",
        },
      ]
}

function sizeFindings(file: RepoFile, data: Buffer): Finding[] {
  if (
    data.length <= maxKilobytes * kilobyte ||
    file.path === "pnpm-lock.yaml"
  ) {
    return []
  }
  const size = Math.round(data.length / kilobyte)
  return [
    {
      file: file.path,
      message: `File is ${String(size)} KB (limit ${String(maxKilobytes)} KB). Generate it at build time, shrink it, or keep it out of git.`,
    },
  ]
}

function brandFindings(
  file: RepoFile,
  data: Buffer,
  context: Context
): Finding[] {
  const source = context.brandHashes.get(path.posix.basename(file.path))
  if (!source || brandAsset.test(file.path) || source.hash === sha256(data)) {
    return []
  }
  return [
    {
      file: file.path,
      message: `Differs from ${source.path}. Copy brand assets from packages/brand (run its generate script) instead of editing copies.`,
    },
  ]
}

function secretFindings(file: RepoFile, text: string): Finding[] {
  return secretPatterns.flatMap(([pattern, kind]) => {
    const match = pattern.exec(text)
    return match === null
      ? []
      : [
          {
            file: file.path,
            line: lineOf(text, match.index),
            message: `Looks like a ${kind}. Remove it, rotate it, and load it from the environment instead.`,
          },
        ]
  })
}

function swiftFindings(file: RepoFile, text: string): Finding[] {
  if (!file.path.endsWith(".swift")) {
    return []
  }
  return text
    .split("\n")
    .flatMap((line, index) =>
      swiftRules
        .filter(([pattern]) => pattern.test(line))
        .map(([, message]) => ({ file: file.path, line: index + 1, message }))
    )
}

function dependencyFindings(file: RepoFile, text: string): Finding[] {
  if (path.posix.basename(file.path) !== "package.json") {
    return []
  }
  const manifest = parseJsonObject(text)
  if (manifest === null) {
    return []
  }
  return dependencyFields.flatMap((field) =>
    Object.entries(objectField(manifest, field))
      .filter(
        ([, range]) =>
          typeof range === "string" && unpinnedRange.test(range.trim())
      )
      .map(([name, range]) => ({
        file: file.path,
        message: `${name} uses "${String(range)}". Pin a version range (for example "^1.2.3") so installs are reproducible.`,
      }))
  )
}

function contentFindings(file: RepoFile, context: Context): Finding[] {
  const data = file.read()
  const findings = [
    ...sizeFindings(file, data),
    ...brandFindings(file, data, context),
  ]
  if (!isText(data)) {
    return findings
  }
  const text = data.toString("utf8")
  return [
    ...findings,
    ...secretFindings(file, text),
    ...swiftFindings(file, text),
    ...dependencyFindings(file, text),
  ]
}

function contextFor(files: readonly RepoFile[]): Context {
  const brandHashes = new Map(
    files
      .filter((file) => brandAsset.test(file.path))
      .map((file) => [
        path.posix.basename(file.path),
        { hash: sha256(file.read()), path: file.path },
      ])
  )
  return { brandHashes, paths: new Set(files.map((file) => file.path)) }
}

export function checkRepoFiles(files: readonly RepoFile[]): Finding[] {
  const context = contextFor(files)
  return files.flatMap((file) => [
    ...forbiddenPathFindings(file),
    ...fontFindings(file, context),
    ...contentFindings(file, context),
  ])
}
