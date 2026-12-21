import { newSite } from "@workspace/core"
import { createSiteStore } from "@workspace/db"
import { createTestDatabase } from "@workspace/db/testing"
import { describe, expect, it } from "vite-plus/test"
import { createAuth } from "./auth"
import type { AuthEmail } from "./auth"
import { authSettingsFromEnv } from "./settings"

const baseURL = "http://localhost:3000"
const pgliteAndScryptTimeout = 30_000

async function setup(env: Record<string, string> = {}) {
  const db = await createTestDatabase()
  const outbox: AuthEmail[] = []
  const settings = authSettingsFromEnv({
    BETTER_AUTH_SECRET: "test-secret-that-is-long-enough-for-better-auth",
    BETTER_AUTH_URL: baseURL,
    AUTH_EMAIL_PASSWORD: "true",
    ...env,
  })
  const auth = createAuth({
    db,
    settings,
    sendEmail: async (email) => {
      await Promise.resolve()
      outbox.push(email)
    },
  })
  return { auth, outbox, db }
}

function native(path: string, body: unknown) {
  return new Request(`${baseURL}/api/auth${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })
}

function post(path: string, body: unknown) {
  return new Request(`${baseURL}/api/auth${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: baseURL },
    body: JSON.stringify(body),
  })
}

const credentials = {
  email: "luca@example.com",
  password: "a-long-test-password",
  name: "Luca",
}

describe("auth", { timeout: pgliteAndScryptTimeout }, () => {
  it("signs up, signs in and resolves the session from a cookie", async () => {
    const { auth } = await setup()
    const signUp = await auth.handler(post("/sign-up/email", credentials))
    expect(signUp.status).toBe(200)
    const signIn = await auth.handler(
      post("/sign-in/email", {
        email: credentials.email,
        password: credentials.password,
      })
    )
    const cookie = String(signIn.headers.get("set-cookie"))
    const session = await auth.api.getSession({
      headers: new Headers({ cookie }),
    })
    expect(session?.user.email).toBe(credentials.email)
  })

  it("resolves the session from a bearer token for native apps", async () => {
    const { auth } = await setup()
    const signUp = await auth.handler(post("/sign-up/email", credentials))
    const token = String(signUp.headers.get("set-auth-token"))
    expect(token).toMatch(/\S{20,}/u)
    const session = await auth.api.getSession({
      headers: new Headers({ authorization: `Bearer ${token}` }),
    })
    expect(session?.user.name).toBe("Luca")
  })

  it("rejects password sign-up when it is turned off", async () => {
    const { auth } = await setup({ AUTH_EMAIL_PASSWORD: "false" })
    const signUp = await auth.handler(post("/sign-up/email", credentials))
    expect(signUp.status).not.toBe(200)
  })

  it("emails a magic link", async () => {
    const { auth, outbox } = await setup()
    const response = await auth.handler(
      post("/sign-in/magic-link", { email: "new@example.com" })
    )
    expect(response.status).toBe(200)
    expect(outbox).toHaveLength(1)
    expect(outbox[0]?.text).toContain("/api/auth/magic-link/verify")
  })

  it("signs a native app in with an emailed code and a bearer token", async () => {
    const { auth, outbox } = await setup()
    const sent = await auth.handler(
      native("/email-otp/send-verification-otp", {
        email: "phone@example.com",
        type: "sign-in",
      })
    )
    expect(sent.status).toBe(200)
    const [email] = outbox
    const code = String(String(email?.text).split("\n\n")[2])
    expect(code).toMatch(/^\d{6}$/u)
    expect(email?.subject).toBe(`${code} is your fio code`)
    const signIn = await auth.handler(
      native("/sign-in/email-otp", { email: "phone@example.com", otp: code })
    )
    expect(signIn.status).toBe(200)
    const token = String(signIn.headers.get("set-auth-token"))
    const session = await auth.api.getSession({
      headers: new Headers({ authorization: `Bearer ${token}` }),
    })
    expect(session?.user.email).toBe("phone@example.com")
  })

  it("tells whether an email has an account and nothing more", async () => {
    const { auth } = await setup()
    const before = await auth.handler(
      post("/email-status", { email: credentials.email })
    )
    await expect(before.json()).resolves.toStrictEqual({ known: false })
    await auth.handler(post("/sign-up/email", credentials))
    const after = await auth.handler(
      post("/email-status", { email: "Luca@Example.com" })
    )
    await expect(after.json()).resolves.toStrictEqual({ known: true })
  })

  it("allows five email checks a minute from one address", async () => {
    const secure = "https://fio.example.com"
    const { auth } = await setup({ BETTER_AUTH_URL: secure })
    const check = async (ip: string) => {
      const response = await auth.handler(
        new Request(`${secure}/api/auth/email-status`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: secure,
            "cf-connecting-ip": ip,
          },
          body: JSON.stringify({ email: credentials.email }),
        })
      )
      return response.status
    }
    const statuses = await Promise.all(
      Array.from({ length: 6 }, () => "203.0.113.7").map(async (ip) => {
        const status = await check(ip)
        return status
      })
    )
    expect(statuses.toSorted((a, b) => a - b)).toStrictEqual([
      200, 200, 200, 200, 200, 429,
    ])
    await expect(check("203.0.113.8")).resolves.toBe(200)
  })

  it("deletes the account, its sessions and its lone sites", async () => {
    const { auth, outbox, db } = await setup()
    const signUp = await auth.handler(post("/sign-up/email", credentials))
    const token = String(signUp.headers.get("set-auth-token"))
    const headers = new Headers({ authorization: `Bearer ${token}` })
    const session = await auth.api.getSession({ headers })
    const userId = String(session?.user.id)
    const store = createSiteStore(db)
    const site = await store.create(newSite("Home"), userId)
    await auth.api.deleteUser({ headers, body: {} })
    await expect(auth.api.getSession({ headers })).resolves.toBeNull()
    await expect(store.get(site.id)).resolves.toBeNull()
    expect(outbox.at(-1)?.subject).toBe("Your fio account is deleted")
  })
})
