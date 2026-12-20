const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
const tokenLength = 22
const hexRadix = 16
const hexWidth = 2

export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(tokenLength))
  return [...bytes]
    .map((byte) => alphabet.charAt(byte % alphabet.length))
    .join("")
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  )
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(hexRadix).padStart(hexWidth, "0"))
    .join("")
}
