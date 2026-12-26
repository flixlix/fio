import { users } from "@workspace/db"
import {
  decodeJwt,
  decodeProtectedHeader,
  exportPKCS8,
  generateKeyPair,
} from "jose"
import { describe, expect, it } from "vite-plus/test"
import { appleClientSecret } from "./providers"
import { issuer, setup } from "./testing"

const pgliteTimeout = 30_000
const email = "luca@example.com"

async function appleEnv() {
  const { privateKey } = await generateKeyPair("ES256", { extractable: true })
  return {
    APPLE_CLIENT_ID: "how.fio.signin",
    APPLE_CLIENT_SECRET: await exportPKCS8(privateKey),
    APPLE_TEAM_ID: "TEAM123456",
    APPLE_KEY_ID: "KEY1234567",
    APPLE_APP_BUNDLE_ID: "app.fio.Fio",
  }
}

describe("sign in with Apple", { timeout: pgliteTimeout }, () => {
  it("signs the iPhone app in with a token for its bundle", async () => {
    const { db, post } = await setup(await appleEnv())
    const sign = await issuer("https://appleid.apple.com")
    const response = await post("/sign-in/social", {
      provider: "apple",
      idToken: {
        token: await sign("app.fio.Fio", { email }),
        user: { name: { firstName: "Luca", lastName: "F" } },
      },
    })
    expect(response.status).toBe(200)
    const [user] = await db.select().from(users)
    expect(user).toMatchObject({ email, name: "Luca F" })
  })

  it("sends the web to Apple with the Services ID", async () => {
    const { post } = await setup(await appleEnv())
    const response = await post("/sign-in/social", { provider: "apple" })
    await expect(response.text()).resolves.toContain("client_id=how.fio.signin")
  })

  it("signs a short-lived client secret", async () => {
    const env = await appleEnv()
    const secret = await appleClientSecret({
      clientId: env.APPLE_CLIENT_ID,
      privateKey: env.APPLE_CLIENT_SECRET,
      teamId: env.APPLE_TEAM_ID,
      keyId: env.APPLE_KEY_ID,
      appBundleIdentifier: null,
    })
    expect(decodeProtectedHeader(secret).kid).toBe("KEY1234567")
    expect(decodeJwt(secret)).toMatchObject({
      iss: "TEAM123456",
      sub: "how.fio.signin",
      aud: "https://appleid.apple.com",
    })
  })

  it("leaves the other ways to sign in working when the key is broken", async () => {
    const { post } = await setup({
      ...(await appleEnv()),
      APPLE_CLIENT_SECRET: "not a key",
    })
    const apple = await post("/sign-in/social", { provider: "apple" })
    expect(apple.status).toBe(404)
    const link = await post("/sign-in/magic-link", { email })
    expect(link.status).toBe(200)
  })
})
