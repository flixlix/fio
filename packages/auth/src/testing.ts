import { createTestDatabase } from "@workspace/db/testing"
import { SignJWT, exportJWK, generateKeyPair } from "jose"
import { vi } from "vite-plus/test"
import { createAuth } from "./auth"
import { authSettingsFromEnv } from "./settings"

const baseURL = "http://localhost:3000"
const algorithm = "RS256"
const header = { alg: algorithm, kid: "test" }

export async function setup(env: Record<string, string>) {
  const db = await createTestDatabase()
  const auth = createAuth({
    db,
    settings: authSettingsFromEnv({
      BETTER_AUTH_SECRET: "test-secret-that-is-long-enough-for-better-auth",
      BETTER_AUTH_URL: baseURL,
      AUTH_EMAIL_PASSWORD: "true",
      ...env,
    }),
    sendEmail: async () => {
      await Promise.resolve()
    },
  })
  const post = async (path: string, body: unknown) => {
    const response = await auth.handler(
      new Request(`${baseURL}/api/auth${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: baseURL },
        body: JSON.stringify(body),
      })
    )
    return response
  }
  return { db, post }
}

export async function issuer(iss: string) {
  const { publicKey, privateKey } = await generateKeyPair(algorithm)
  const jwk = { ...(await exportJWK(publicKey)), ...header, use: "sig" }
  vi.stubGlobal("fetch", async () => {
    await Promise.resolve()
    return Response.json({ keys: [jwk] })
  })
  return async (audience: string, claims: Record<string, unknown>) => {
    const token = await new SignJWT({ email_verified: true, ...claims })
      .setProtectedHeader(header)
      .setIssuer(iss)
      .setAudience(audience)
      .setSubject("provider-user")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey)
    return token
  }
}
