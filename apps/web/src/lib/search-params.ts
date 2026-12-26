import type { z } from "zod"

function validEntries(schema: z.ZodObject, raw: Record<string, unknown>) {
  const loose = schema.partial()
  return Object.fromEntries(
    Object.entries(raw).filter(
      ([key, value]) => loose.safeParse({ [key]: value }).success
    )
  )
}

export function lenientSearch<S extends z.ZodObject>(schema: S) {
  return (raw: Record<string, unknown>): z.output<S> =>
    schema.parse(validEntries(schema, raw))
}
