import { parseSite } from "./parse"
import type { Site } from "./schema"
import seed from "./seed.json" with { type: "json" }

export function createSeedSite(): Site {
  return parseSite(structuredClone(seed))
}
