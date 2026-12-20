import path from "node:path"
import { fileURLToPath } from "node:url"

import { createMemoryRepository, createRepository } from "@workspace/core"
import type { RepositoryOptions, SiteRepository } from "@workspace/core"

import { usageError } from "./errors"
import { createFileStore } from "./file-store"
import { createHttpRepository } from "./http-target"

export type TargetKind = "file" | "memory" | "http"

export type Target = {
  kind: TargetKind
  location: string
  repository: SiteRepository
}

export type TargetEnv = {
  cwd: string
  env: Readonly<Record<string, string | undefined>>
  now?: () => Date
}

export const repoRoot = fileURLToPath(new URL("../../../", import.meta.url))

export function defaultStateDir(env: TargetEnv["env"]) {
  return env["FIO_STATE_DIR"] ?? path.join(repoRoot, ".fio", "state")
}

function repositoryOptions(context: TargetEnv): RepositoryOptions {
  return context.now ? { now: context.now } : {}
}

function fileTarget(dir: string, context: TargetEnv): Target {
  const location = path.resolve(context.cwd, dir)
  const store = createFileStore(location)
  return {
    kind: "file",
    location,
    repository: createRepository(store, repositoryOptions(context)),
  }
}

export function openTarget(spec: string | null, context: TargetEnv): Target {
  const value = spec ?? context.env["FIO_TARGET"] ?? "file"
  if (value === "file") return fileTarget(defaultStateDir(context.env), context)
  if (value.startsWith("file:")) {
    return fileTarget(value.slice("file:".length), context)
  }
  if (value === "memory") {
    return {
      kind: "memory",
      location: "memory",
      repository: createMemoryRepository([], repositoryOptions(context)),
    }
  }
  if (/^https?:\/\//u.test(value)) {
    return {
      kind: "http",
      location: value,
      repository: createHttpRepository({
        baseUrl: value,
        token: context.env["FIO_TOKEN"] ?? null,
      }),
    }
  }
  throw usageError(`Unknown target "${value}"`, [
    "Use file, file:<dir>, memory or an http(s):// URL of a running fio app.",
  ])
}
