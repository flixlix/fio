import path from "node:path"

import { objectField, parseJsonObject } from "./json.ts"
import type { JsonObject } from "./json.ts"
import type { Finding, RepoFile } from "./types.ts"

export const baseConfig = "tsconfig.base.json"

export const requiredFlags = [
  "strict",
  "noUncheckedIndexedAccess",
  "exactOptionalPropertyTypes",
  "noImplicitOverride",
  "noImplicitReturns",
  "noPropertyAccessFromIndexSignature",
  "noFallthroughCasesInSwitch",
  "noUnusedLocals",
  "noUnusedParameters",
  "noUncheckedSideEffectImports",
  "verbatimModuleSyntax",
  "erasableSyntaxOnly",
  "isolatedModules",
] as const

export const forbiddenFlags = [
  "allowUnreachableCode",
  "allowUnusedLabels",
] as const

const packageConfig =
  /^(?:apps|packages|tooling)\/[^/]+\/tsconfig(?:\.[\w-]+)?\.json$/u

function isCheckedConfig(file: RepoFile): boolean {
  return file.path === "tsconfig.json" || packageConfig.test(file.path)
}

function extendsFindings(file: RepoFile, config: JsonObject): Finding[] {
  const expected = path.posix.relative(
    path.posix.dirname(file.path),
    baseConfig
  )
  const extended = config["extends"]
  const extendsList: readonly unknown[] = Array.isArray(extended)
    ? extended
    : [extended]
  if (extendsList.includes(expected) || extendsList.includes(`./${expected}`)) {
    return []
  }
  return [
    {
      file: file.path,
      message: `Add "extends": "${expected}" so this package gets the shared strict flags (${requiredFlags.join(", ")}).`,
    },
  ]
}

function flagFindings(file: RepoFile, options: JsonObject): Finding[] {
  const weakened = requiredFlags.filter((flag) => options[flag] === false)
  const loosened = forbiddenFlags.filter((flag) => options[flag] === true)
  return [...weakened, ...loosened].map((flag) => ({
    file: file.path,
    message: `Don't change ${flag} from the shared base. Fix the code it reports instead.`,
  }))
}

function aliasFindings(file: RepoFile, options: JsonObject): Finding[] {
  return Object.keys(objectField(options, "paths"))
    .filter((alias) => alias.startsWith("@workspace/"))
    .filter(
      (alias) => !file.path.startsWith(`packages/${alias.split("/")[1] ?? ""}/`)
    )
    .map((alias) => ({
      file: file.path,
      message: `Remove the "${alias}" path alias. Import workspace packages through their package.json "exports" so the boundary holds.`,
    }))
}

function configFindings(file: RepoFile): Finding[] {
  const config = parseJsonObject(file.read().toString("utf8"))
  if (config === null) {
    return [
      {
        file: file.path,
        message:
          "Not a valid JSON object. Remove comments and trailing commas.",
      },
    ]
  }
  const options = objectField(config, "compilerOptions")
  return [
    ...extendsFindings(file, config),
    ...flagFindings(file, options),
    ...aliasFindings(file, options),
  ]
}

export function checkTsconfigs(files: readonly RepoFile[]): Finding[] {
  if (!files.some((file) => file.path === baseConfig)) {
    return [
      {
        file: baseConfig,
        message: `Missing ${baseConfig}. Every package's tsconfig extends it so all code gets the same strict flags.`,
      },
    ]
  }
  return files
    .filter((file) => isCheckedConfig(file))
    .flatMap((file) => configFindings(file))
}
