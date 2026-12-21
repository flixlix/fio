import { siteSchema } from "./schema"
import type { Site } from "./schema"
import { upgradeSite } from "./upgrade"

export class ImportError extends Error {
  public readonly details: string[]

  public constructor(message: string, details: string[] = []) {
    super(message)
    this.name = "ImportError"
    this.details = details
  }
}

export function parseSite(value: unknown): Site {
  const result = siteSchema.safeParse(upgradeSite(value))
  if (!result.success) {
    throw new ImportError(
      "This file is not a valid fio site.",
      result.error.issues.map(
        (i) => `${i.path.length > 0 ? i.path.join(".") : "site"}: ${i.message}`
      )
    )
  }
  return result.data
}
