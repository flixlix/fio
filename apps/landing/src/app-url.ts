const configured: unknown = import.meta.env["VITE_APP_ORIGIN"]
const origin =
  typeof configured === "string" && configured !== ""
    ? configured
    : "https://app.usefio.app"

export function appUrl(path: string): string {
  return `${origin}${path}`
}
