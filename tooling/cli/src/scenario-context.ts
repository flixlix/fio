export type Context = {
  ids: Set<string>
  rooms: Map<string, string>
  errors: string[]
}

export function slug(text: string) {
  const value = text
    .normalize("NFKD")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "")
  return value === "" ? "x" : value
}

export function claim(context: Context, explicit: string | null, base: string) {
  if (explicit !== null) {
    if (context.ids.has(explicit)) {
      context.errors.push(`Duplicate id ${explicit}`)
    }
    context.ids.add(explicit)
    return explicit
  }
  let id = base
  for (let n = 2; context.ids.has(id); n += 1) id = `${base}-${String(n)}`
  context.ids.add(id)
  return id
}

export function roomRef(context: Context, room: string | null, where: string) {
  if (room === null) return null
  const id = context.rooms.get(room.trim().toLowerCase())
  if (typeof id === "string") return id
  const known = [...context.rooms.keys()].join(", ")
  context.errors.push(`${where}: unknown room "${room}" (known: ${known})`)
  return null
}
