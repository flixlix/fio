export function quoted(text: string): string {
  return `“${text}”`
}

export function counted(n: number, one: string, many = `${one}s`): string {
  return `${String(n)} ${n === 1 ? one : many}`
}

export type Pair<T> = { from: T; to: T }

export type Compared<T> = { added: T[]; removed: T[]; kept: Pair<T>[] }

export function compareById<T extends { id: string }>(
  from: readonly T[],
  to: readonly T[]
): Compared<T> {
  const before = new Map(from.map((item) => [item.id, item]))
  const after = new Set(to.map((item) => item.id))
  return {
    added: to.filter((item) => !before.has(item.id)),
    removed: from.filter((item) => !after.has(item.id)),
    kept: to.flatMap((item) => {
      const old = before.get(item.id)
      return old ? [{ from: old, to: item }] : []
    }),
  }
}

const listed = 3

export function eachOrCount<T>(
  items: readonly T[],
  each: (item: T) => string,
  many: (count: number) => string
): string[] {
  return items.length > listed
    ? [many(items.length)]
    : items.map((item) => each(item))
}
