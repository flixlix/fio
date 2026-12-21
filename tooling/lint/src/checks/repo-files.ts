import { createHash } from "node:crypto"
import path from "node:path"

import { objectField, parseJsonObject } from "./json.ts"
import { forbiddenPaths, secretPatterns, swiftRules } from "./repo-rules.ts"
import type { Finding, RepoFile } from "./types.ts"

type Context = {
  readonly brandHashes: ReadonlyMap<string, { hash: string; path: string }>
  readonly paths: ReadonlySet<string>
}

const kilobyte = 1024
const maxKilobytes = 300
const binaryProbeBytes = 8000
const maxSwiftLines = 200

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

function swiftLengthFindings(file: RepoFile, text: string): Finding[] {
  const lines = text.split("\n").filter((line) => line.trim() !== "").length
  return lines > maxSwiftLines
    ? [
        {
          file: file.path,
          message: `File has ${String(lines)} non-blank lines (limit ${String(maxSwiftLines)}). Split it into smaller files.`,
        },
      ]
    : []
}

function swiftFindings(file: RepoFile, text: string): Finding[] {
  if (!file.path.endsWith(".swift")) {
    return []
  }
  return [...swiftLengthFindings(file, text), ...swiftLineFindings(file, text)]
}

function swiftLineFindings(file: RepoFile, text: string): Finding[] {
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
