import type { z } from "zod"

export type SearchPatch<T> = {
  [K in keyof T]?: Exclude<T[K], undefined> | null
}

export function hasText(value?: string) {
  return (value ?? "") !== ""
}

function withoutNulls(values: object) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => (value ?? null) !== null)
  )
}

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

export function patchSearch<S extends z.ZodObject>(
  schema: S,
  prev: z.output<S>,
  patch: SearchPatch<z.output<S>>
): z.output<S> {
  return schema.parse(withoutNulls({ ...prev, ...patch }))
}
