export function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
}

export function slugify(value: string) {
  return normalizeText(value)
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function lowerFirst(text: string) {
  const [first = ""] = text.split(/\s/)
  if (/[A-Z]/.test(first.slice(1))) return text
  return text.charAt(0).toLowerCase() + text.slice(1)
}
