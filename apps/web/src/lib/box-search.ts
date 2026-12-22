export type BoxSearch = { box?: string; at?: string }

export function validateBox(search: Record<string, unknown>): BoxSearch {
  const { box, at } = search
  return {
    ...(typeof box === "string" && box !== "" ? { box } : {}),
    ...(typeof at === "string" && at !== "" ? { at } : {}),
  }
}
