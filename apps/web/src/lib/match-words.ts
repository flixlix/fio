import { normalizeText } from "@workspace/core"

export function matchWords(
  item: { label: string; keywords?: string[] },
  query: string
) {
  const text = normalizeText([item.label, ...(item.keywords ?? [])].join(" "))
  return normalizeText(query)
    .split(/\s+/u)
    .filter((token) => token !== "")
    .every((token) => text.includes(token))
}
