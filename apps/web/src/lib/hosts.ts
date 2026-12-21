const configured: unknown = import.meta.env["VITE_LANDING_HOST"]
const landingHost = typeof configured === "string" ? configured : ""

export const LANDING_PATH = "/landing"

function protocolFor(host: string): string {
  return host.startsWith("localhost") ? "http:" : "https:"
}

export function isLandingHost(host: string): boolean {
  return landingHost !== "" && host === landingHost
}

export function appUrl(path: string): string {
  if (landingHost === "") return path
  return `${protocolFor(landingHost)}//app.${landingHost}${path}`
}

function landingUrl(): string {
  if (landingHost === "") return LANDING_PATH
  return `${protocolFor(landingHost)}//${landingHost}/`
}

function stays(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === LANDING_PATH ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/_") ||
    /\.[a-z0-9]+$/iu.test(pathname)
  )
}

export function hostRedirect(url: URL): string | null {
  if (landingHost === "") return null
  if (url.host === landingHost && !stays(url.pathname)) {
    return appUrl(`${url.pathname}${url.search}`)
  }
  if (url.host === `app.${landingHost}` && url.pathname === LANDING_PATH) {
    return landingUrl()
  }
  return null
}
