import type { StorageLike } from "./stores"

function missing(): never {
  throw new Error("Missing value")
}

export function must<T>(value: T | null | undefined): T {
  return value ?? missing()
}

export function fixedNow(): Date {
  return new Date("2026-12-20T10:00:00.000Z")
}

export function memoryStorage(): StorageLike {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
}
