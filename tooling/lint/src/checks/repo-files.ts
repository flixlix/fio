import { createHash } from "node:crypto"
import { basename, dirname } from "node:path"

import type { Finding, RepoFile } from "./types.ts"

const maxBytes = 300 * 1024

const forbiddenPaths: [RegExp, string][] = [
  [
    /^\.agents\//,
    "Agent skills stay out of git. Remove .agents/ from the index (git rm -r --cached .agents).",
  ],
  [
    /^\.claude\//,
    "Agent settings stay out of git. Remove .claude/ from the index (git rm -r --cached .claude).",
  ],
  [
    /(^|\/)skills-lock\.json$/,
    "skills-lock.json stays out of git. Remove it from the index.",
  ],
  [
    /(^|\/)\.env(\.(?!example$)[\w.-]+)?$/,
    "Env files hold secrets. Remove it from the index and keep it local; commit a .env.example instead.",
  ],
]

const secretPatterns: [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "private key"],
  [/\bAKIA[0-9A-Z]{16}\b/, "AWS access key"],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}\b/, "GitHub token"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/, "Slack token"],
  [/\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{24,}\b/, "API secret key"],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, "Google API key"],
]

const fontFile = /\.(ttf|otf|woff2?|eot)$/i
const allowedFont = /^Geist(Mono)?[-\w]*\.(ttf|otf|woff2?)$/
const brandAsset = /^packages\/brand\/.+\.(png|svg|ico|jpg|webp)$/

const swiftPatterns: [RegExp, string][] = [
  [/\btry!/, "Avoid try!. Use do/catch or try? and handle the failure."],
  [
    /[\w)\]]\s+as!\s/,
    "Avoid as!. Use as? with a guard so a bad value can't crash the app.",
  ],
  [
    /(^|[^\w.])print\(/,
    "Remove print(). Use Logger from os if the message must stay.",
  ],
  [
    /\b(fatalError|preconditionFailure)\(/,
    "Avoid crashing on purpose. Return an error or a fallback.",
  ],
  [
    /\b(?:UI|NS)?Color\((?:white|red|hue):/,
    "Raw colour. Use a named colour from the asset catalog or the theme in Typography.swift.",
  ],
]

const unpinnedRange = /^(latest|next|\*|x|)$/

const isText = (data: Buffer) => !data.subarray(0, 8000).includes(0)

const lineOf = (text: string, index: number) =>
  text.slice(0, index).split("\n").length

export function checkRepoFiles(files: RepoFile[]): Finding[] {
  const findings: Finding[] = []
  const paths = new Set(files.map((file) => file.path))
  const brandHashes = new Map<string, { path: string; hash: string }>()
  const hash = (data: Buffer) => createHash("sha256").update(data).digest("hex")

  for (const file of files) {
    if (brandAsset.test(file.path)) {
      brandHashes.set(basename(file.path), {
        path: file.path,
        hash: hash(file.read()),
      })
    }
  }

  for (const file of files) {
    const { path } = file
    for (const [pattern, message] of forbiddenPaths) {
      if (pattern.test(path)) findings.push({ file: path, message })
    }
    if (/satoshi/i.test(path)) {
      findings.push({
        file: path,
        message:
          "Satoshi's licence doesn't allow committing it. Use Geist (OFL) instead.",
      })
    }
    if (fontFile.test(path)) {
      const name = basename(path)
      if (!allowedFont.test(name)) {
        findings.push({
          file: path,
          message:
            "Only Geist fonts (SIL OFL) may be committed. Check the font's licence, or load it from a package instead.",
        })
      } else if (!paths.has(`${dirname(path)}/OFL.txt`)) {
        findings.push({
          file: path,
          message:
            "Geist is OFL-licensed: commit OFL.txt next to the font files.",
        })
      }
    }
    const data = file.read()
    if (data.length > maxBytes && path !== "pnpm-lock.yaml") {
      findings.push({
        file: path,
        message: `File is ${Math.round(data.length / 1024)} KB (limit ${maxBytes / 1024} KB). Generate it at build time, shrink it, or keep it out of git.`,
      })
    }
    const brandCopy = brandHashes.get(basename(path))
    if (brandCopy && !brandAsset.test(path) && brandCopy.hash !== hash(data)) {
      findings.push({
        file: path,
        message: `Differs from ${brandCopy.path}. Copy brand assets from packages/brand (run its generate script) instead of editing copies.`,
      })
    }
    if (!isText(data)) continue
    const text = data.toString("utf8")
    for (const [pattern, kind] of secretPatterns) {
      const match = pattern.exec(text)
      if (match) {
        findings.push({
          file: path,
          line: lineOf(text, match.index),
          message: `Looks like a ${kind}. Remove it, rotate it, and load it from the environment instead.`,
        })
      }
    }
    if (path.endsWith(".swift")) {
      text.split("\n").forEach((line, index) => {
        for (const [pattern, message] of swiftPatterns) {
          if (pattern.test(line))
            findings.push({ file: path, line: index + 1, message })
        }
      })
    }
    if (basename(path) === "package.json") {
      let manifest: unknown
      try {
        manifest = JSON.parse(text)
      } catch {
        continue
      }
      if (typeof manifest !== "object" || manifest === null) continue
      for (const field of [
        "dependencies",
        "devDependencies",
        "peerDependencies",
        "optionalDependencies",
      ]) {
        const deps: unknown = Reflect.get(manifest, field)
        if (typeof deps !== "object" || deps === null) continue
        for (const [name, range] of Object.entries(deps)) {
          if (typeof range === "string" && unpinnedRange.test(range.trim())) {
            findings.push({
              file: path,
              message: `${name} uses "${range}". Pin a version range (for example "^1.2.3") so installs are reproducible.`,
            })
          }
        }
      }
    }
  }
  return findings
}
