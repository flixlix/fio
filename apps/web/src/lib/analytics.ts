import { configure, event, view } from "onedollarstats"

const dashboardHost = "fio.how"
const appHost = `app.${dashboardHost}`
const pathPrefix = "/app"
const viewSearchKeys = ["need"] as const

type SignInMethod = "password" | "link" | "passkey"
type Count = "none" | "one" | "many"

type Events = {
  "Signed up": { method: SignInMethod }
  "Signed in": { method: SignInMethod }
  "Sign-in link sent": Record<string, never>
  "Signed out": Record<string, never>
  "Account deleted": Record<string, never>
  "Site created": { from: "setup" | "example" | "file" }
  "Site imported": Record<string, never>
  "Site exported": { as: "file" | "copy" }
  "Site removed": { how: "delete" | "leave" }
  "Labels downloaded": { qr: "yes" | "no" }
  "Share link created": Record<string, never>
  "Share link revoked": Record<string, never>
  "Item link copied": { item: "breaker" | "port" }
  Searched: { results: Count; need: string }
  Asked: Record<string, never>
}

type EventName = keyof Events

const state = { path: pathPrefix, viewed: "", on: false }

function start(): boolean {
  if (state.on) return true
  if (globalThis.location.hostname !== appHost) return false
  configure({ hostname: dashboardHost, autocollect: false })
  state.on = true
  return true
}

function routePath(fullPath: string): string {
  const pattern = fullPath
    .replaceAll(/\$(?<param>\w+)/gu, ":$<param>")
    .replace(/\/$/u, "")
  return `${pathPrefix}${pattern}`
}

export function countOf(n: number): Count {
  if (n === 0) return "none"
  return n === 1 ? "one" : "many"
}

export function trackView(
  fullPath: string,
  search: Record<string, unknown>
): void {
  const path = routePath(fullPath)
  const props: Record<string, string> = {}
  for (const key of viewSearchKeys) {
    const value = search[key]
    if (typeof value === "string") props[key] = value
  }
  const key = `${path}?${new URLSearchParams(props).toString()}`
  state.path = path
  if (key === state.viewed || !start()) return
  state.viewed = key
  void view(path, props)
}

export function track<Name extends EventName>(
  name: Name,
  props: Events[Name]
): void {
  if (!start()) return
  void event(name, state.path, props)
}
