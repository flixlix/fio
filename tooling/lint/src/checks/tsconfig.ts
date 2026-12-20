import { dirname, posix } from "node:path"

import type { Finding, RepoFile } from "./types.ts"

export const baseConfig = "tsconfig.base.json"

export const requiredFlags = [
  "strict",
  "noUncheckedIndexedAccess",
  "noImplicitOverride",
  "noFallthroughCasesInSwitch",
  "verbatimModuleSyntax",
] as const

const packageConfig =
  /^(apps|packages|tooling)\/[^/]+\/tsconfig(\.[\w-]+)?\.json$/

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

export function checkTsconfigs(files: RepoFile[]): Finding[] {
  const findings: Finding[] = []
  const paths = new Set(files.map((file) => file.path))
  if (!paths.has(baseConfig)) {
    return [
      {
        file: baseConfig,
        message: `Missing ${baseConfig}. Every package's tsconfig extends it so all code gets the same strict flags.`,
      },
    ]
  }
  for (const file of files) {
    if (!packageConfig.test(file.path) && file.path !== "tsconfig.json")
      continue
    let config: unknown
    try {
      config = JSON.parse(file.read().toString("utf8"))
    } catch {
      findings.push({
        file: file.path,
        message: "Not valid JSON. Remove comments and trailing commas.",
      })
      continue
    }
    if (!isRecord(config)) continue
    const extended = config.extends
    const expected = posix.relative(dirname(file.path), baseConfig)
    const extendsList = Array.isArray(extended) ? extended : [extended]
    if (
      !extendsList.includes(expected) &&
      !extendsList.includes(`./${expected}`)
    ) {
      findings.push({
        file: file.path,
        message: `Add "extends": "${expected}" so this package gets the shared strict flags (${requiredFlags.join(", ")}).`,
      })
    }
    const options = isRecord(config.compilerOptions)
      ? config.compilerOptions
      : {}
    for (const flag of requiredFlags) {
      if (options[flag] === false) {
        findings.push({
          file: file.path,
          message: `Don't turn off ${flag}. Fix the code it reports instead.`,
        })
      }
    }
    if (isRecord(options.paths)) {
      for (const alias of Object.keys(options.paths)) {
        if (
          alias.startsWith("@workspace/") &&
          !file.path.startsWith(`packages/${alias.split("/")[1]}/`)
        ) {
          findings.push({
            file: file.path,
            message: `Remove the "${alias}" path alias. Import workspace packages through their package.json "exports" so the boundary holds.`,
          })
        }
      }
    }
  }
  return findings
}
