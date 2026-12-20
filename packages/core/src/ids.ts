const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz"

export function createId(prefix: string, length = 10): string {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  let out = ""
  for (const b of bytes) out += alphabet[b % alphabet.length]
  return `${prefix}_${out}`
}
