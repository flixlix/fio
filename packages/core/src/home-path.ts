import { EXAMPLE_HOME_ID } from "./example-home"

const idPrefix = "site_"
const sharePattern = /^[0-9A-Za-z]{22}$/u
const pagePattern = /^\/(?<page>s|edit|setup)\/(?<id>\w+)(?<rest>\/.*)?$/u
const homePattern = /^\/home\/(?<name>\w+)(?<rest>\/.*)?$/u
const nestedPattern = /^\/(?<page>edit|setup)\/?$/u

export function isShareToken(value: string): boolean {
  return sharePattern.test(value)
}

function idOf(name: string): string {
  const whole =
    name === EXAMPLE_HOME_ID || isShareToken(name) || name.startsWith(idPrefix)
  return whole ? name : `${idPrefix}${name}`
}

function nameOf(id: string): string | null {
  const name = id.startsWith(idPrefix) ? id.slice(idPrefix.length) : id
  return name !== "" && idOf(name) === id ? name : null
}

export function toHomePath(path: string): string {
  const { page = "", id = "", rest = "" } = pagePattern.exec(path)?.groups ?? {}
  const name = nameOf(id)
  if (name === null) return path
  if (page === "s") return `/home/${name}${rest}`
  return rest.length > 1 ? path : `/home/${name}/${page}`
}

export function fromHomePath(path: string): string {
  const { name = "", rest = "" } = homePattern.exec(path)?.groups ?? {}
  if (name === "") return path
  const id = idOf(name)
  const page = nestedPattern.exec(rest)?.groups?.["page"] ?? ""
  return page === "" ? `/s/${id}${rest}` : `/${page}/${id}`
}
