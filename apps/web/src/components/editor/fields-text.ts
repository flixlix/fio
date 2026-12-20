export function splitList(text: string): string[] {
  return text
    .split(/[,;\n]+/u)
    .map((s) => s.trim())
    .filter(Boolean)
}
