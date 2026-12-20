import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"

import { MUTATION_MEMORY, parseSite, summaryOf } from "@workspace/core"
import type { Site, SiteStore } from "@workspace/core"
import { z } from "zod"

const mutationListSchema = z.array(z.string())
const fileId = /^[\w-]+$/u

function readJson(file: string): unknown {
  if (!existsSync(file)) return null
  return JSON.parse(readFileSync(file, "utf8"))
}

function writeJson(file: string, value: unknown) {
  mkdirSync(path.dirname(file), { recursive: true })
  const temporary = `${file}.${String(process.pid)}.tmp`
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`)
  renameSync(temporary, file)
}

function safeName(id: string) {
  return fileId.test(id) ? id : encodeURIComponent(id)
}

export function createFileStore(dir: string): SiteStore {
  const siteFile = (id: string) =>
    path.join(dir, "sites", `${safeName(id)}.json`)
  const mutationFile = (id: string) =>
    path.join(dir, "mutations", `${safeName(id)}.json`)
  const read = (id: string): Site | null => {
    const value = readJson(siteFile(id))
    return value === null ? null : parseSite(value)
  }
  const mutations = (id: string) =>
    mutationListSchema.safeParse(readJson(mutationFile(id))).data ?? []
  return {
    read,
    write: (site) => {
      writeJson(siteFile(site.id), site)
    },
    delete: (id) => {
      rmSync(siteFile(id), { force: true })
      rmSync(mutationFile(id), { force: true })
    },
    summaries: () => {
      const sitesDir = path.join(dir, "sites")
      if (!existsSync(sitesDir)) return []
      return readdirSync(sitesDir)
        .filter((name) => name.endsWith(".json"))
        .map((name) => parseSite(readJson(path.join(sitesDir, name))))
        .map((site) => summaryOf(site))
    },
    seen: (siteId, id) => mutations(siteId).includes(id),
    remember: (siteId, id) => {
      const list = [...mutations(siteId), id].slice(-MUTATION_MEMORY)
      writeJson(mutationFile(siteId), list)
    },
  }
}
