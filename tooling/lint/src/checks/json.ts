import { z } from "zod"

const jsonObject = z.record(z.string(), z.unknown()).readonly()

export type JsonObject = z.infer<typeof jsonObject>

export function parseJsonObject(text: string): JsonObject | null {
  try {
    return jsonObject.safeParse(JSON.parse(text)).data ?? null
  } catch {
    return null
  }
}

export function objectField(object: JsonObject, key: string): JsonObject {
  return jsonObject.safeParse(object[key]).data ?? {}
}
