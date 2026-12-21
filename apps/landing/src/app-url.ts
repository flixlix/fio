const configured: unknown = import.meta.env["VITE_APP_ORIGIN"]
const origin =
  typeof configured === "string" && configured !== ""
    ? configured
    : "https://app.fio.luca-felix.com"

export function appUrl(path: string): string {
  return `${origin}${path}`
}
