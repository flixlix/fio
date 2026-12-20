import { ImportError, parseSite } from "./parse"
import { fromPrototype } from "./prototype"
import type { Site } from "./schema"

export const EXPORT_FORMAT = "fio.site"
const INDENT = 2

export function exportSite(site: Site): string {
  return JSON.stringify({ format: EXPORT_FORMAT, site }, null, INDENT)
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new ImportError("This is not valid JSON.")
  }
}

export function importSite(text: string): Site {
  const value = parseJson(text)
  if (typeof value !== "object" || value === null) {
    throw new ImportError("This is not a fio export.")
  }
  if ("format" in value && value.format === EXPORT_FORMAT && "site" in value) {
    return parseSite(value.site)
  }
  if ("schemaVersion" in value) return parseSite(value)
  if ("modules" in value || "ports" in value) return fromPrototype(value)
  throw new ImportError("This is not a fio export.")
}
