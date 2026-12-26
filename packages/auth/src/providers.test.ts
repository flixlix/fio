import { users } from "@workspace/db"
import { describe, expect, it } from "vite-plus/test"
import { signInMethods } from "./settings"
import { issuer, setup } from "./testing"

const pgliteTimeout = 30_000
const email = "luca@example.com"
const google = {
  GOOGLE_CLIENT_ID: "web-id,ios-id",
  GOOGLE_CLIENT_SECRET: "google-secret",
}

describe("social sign-in", { timeout: pgliteTimeout }, () => {
  it("signs the iPhone app in with a Google token and keeps no photo", async () => {
    const { db, post } = await setup(google)
    const sign = await issuer("https://accounts.google.com")
    const token = await sign("ios-id", {
      email,
      name: "Luca",
      picture: "https://example.com/luca.png",
      nonce: "once",
    })
    const response = await post("/sign-in/social", {
      provider: "google",
      idToken: { token, nonce: "once" },
    })
    expect(response.status).toBe(200)
    expect(response.headers.get("set-auth-token")).toMatch(/\S{20,}/u)
    const [user] = await db.select().from(users)
    expect(user).toMatchObject({ email, name: "Luca", image: null })
  })

  it("refuses a Google token made for another app or another sign-in", async () => {
    const { post } = await setup(google)
    const sign = await issuer("https://accounts.google.com")
    const foreign = await post("/sign-in/social", {
      provider: "google",
      idToken: { token: await sign("someone-else", { email }) },
    })
    expect(foreign.status).toBe(401)
    const replayed = await post("/sign-in/social", {
      provider: "google",
      idToken: {
        token: await sign("ios-id", { email, nonce: "first" }),
        nonce: "second",
      },
    })
    expect(replayed.status).toBe(401)
  })

  it("opens the existing account when its email was confirmed", async () => {
    const { db, post } = await setup(google)
    await post("/sign-up/email", { email, password: "a-long-one", name: "L" })
    await db.update(users).set({ emailVerified: true })
    const [before] = await db.select().from(users)
    const sign = await issuer("https://accounts.google.com")
    const response = await post("/sign-in/social", {
      provider: "google",
      idToken: { token: await sign("ios-id", { email, name: "Luca" }) },
    })
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      user: { id: before?.id, name: "L" },
    })
  })

  it("refuses an existing account that never confirmed its email", async () => {
    const { db, post } = await setup(google)
    await post("/sign-up/email", { email, password: "a-long-one", name: "L" })
    const sign = await issuer("https://accounts.google.com")
    const response = await post("/sign-in/social", {
      provider: "google",
      idToken: { token: await sign("ios-id", { email }) },
    })
    expect(response.status).toBe(401)
    await expect(db.select().from(users)).resolves.toHaveLength(1)
  })
})

describe(signInMethods, () => {
  it("offers nothing until the settings are filled in", () => {
    const off = {
      google: false,
      googleIosClientId: null,
      apple: false,
      appleOnIos: false,
    }
    expect(signInMethods({})).toStrictEqual(off)
    expect(
      signInMethods({ APPLE_CLIENT_ID: "id", APPLE_CLIENT_SECRET: "key" })
    ).toStrictEqual(off)
  })

  it("offers Google on the web alone, or on the iPhone too", () => {
    expect(
      signInMethods({ ...google, GOOGLE_CLIENT_ID: "web-id" })
    ).toMatchObject({ google: true, googleIosClientId: null })
    expect(signInMethods(google)).toMatchObject({ googleIosClientId: "ios-id" })
  })
})
