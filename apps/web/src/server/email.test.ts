import { describe, expect, it, vi } from "vite-plus/test"
import { EmailNotSentError, emailReady, sendEmail } from "./email"

const job = { to: "a@fio.how", subject: "Hi", text: "Hi", html: "<p>Hi</p>" }

async function withResend(
  status: number,
  run: (calls: () => number) => Promise<void>
): Promise<void> {
  const resend = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response("{}", { status }))
  vi.stubGlobal("fetch", resend)
  try {
    await run(() => resend.mock.calls.length)
  } finally {
    vi.unstubAllGlobals()
  }
}

describe("email delivery", () => {
  it("throws instead of dropping the email when the key is empty", async () => {
    await withResend(200, async (calls) => {
      await expect(
        sendEmail(job, { RESEND_API_KEY: "" })
      ).rejects.toBeInstanceOf(EmailNotSentError)
      await expect(sendEmail(job, {})).rejects.toThrow("RESEND_API_KEY")
      expect(calls()).toBe(0)
    })
  })

  it("sends through Resend when the key is set", async () => {
    await withResend(200, async (calls) => {
      await sendEmail(job, { RESEND_API_KEY: "re_key" })
      expect(calls()).toBe(1)
    })
  })

  it("throws when Resend refuses", async () => {
    await withResend(401, async () => {
      await expect(
        sendEmail(job, { RESEND_API_KEY: "re_key" })
      ).rejects.toThrow("401")
    })
  })

  it("reports ready only with a key", () => {
    expect(emailReady({ RESEND_API_KEY: "" })).toBe(false)
    expect(emailReady({ RESEND_API_KEY: "re_key" })).toBe(true)
  })
})
