export function joinWords(parts: readonly string[], last = "and"): string {
  if (parts.length <= 2) return parts.join(` ${last} `)
  return `${parts.slice(0, -1).join(", ")} ${last} ${parts.at(-1) ?? ""}`
}
