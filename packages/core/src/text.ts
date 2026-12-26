export function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/gu, "")
    .replaceAll(/[\u2018\u2019]/gu, "'")
}

export function slugify(value: string) {
  return normalizeText(value)
    .replaceAll("'", "")
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "")
}

export function lowerFirst(text: string) {
  const [first = ""] = text.split(/\s/u)
  if (/[A-Z]/u.test(first.slice(1))) return text
  return text.charAt(0).toLowerCase() + text.slice(1)
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
