export type BoxSearch = { box?: string }

export function validateBox(search: Record<string, unknown>): BoxSearch {
  const { box } = search
  return typeof box === "string" && box !== "" ? { box } : {}
}
