const configured: unknown = import.meta.env["VITE_APP_ORIGIN"]
const origin =
  typeof configured === "string" && configured !== ""
    ? configured
    : "https://app.fio.how"

export function appUrl(path: string): string {
  return `${origin}${path}`
}

export function clickEvent(place: string) {
  return {
    "data-s-event": "Landing click",
    "data-s-event-props": `place=${place}`,
  }
}
