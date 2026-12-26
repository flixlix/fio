import type { TranslateLabels } from "@workspace/translate"
import { describe, expect, it, vi } from "vite-plus/test"
import {
  translationAllowance,
  translationMessages,
} from "./routes-translations"
import { alice, createHarness } from "./testing"

const pgliteTestTimeout = 30_000

const request = {
  method: "POST",
  path: "/label-translations",
  body: { language: "en", labels: ["Tomadas sótão"] },
}

const translated = {
  status: "translated" as const,
  labels: ["Attic sockets"],
}

describe("translating labels", { timeout: pgliteTestTimeout }, () => {
  it("translates for a signed-in user only", async () => {
    const translate = vi.fn<TranslateLabels>().mockResolvedValue(translated)
    const { call } = await createHarness(null, translate)
    const signedOut = await call(null, request)
    expect(signedOut.status).toBe(401)
    expect(translate).not.toHaveBeenCalled()
    const response = await call(alice, request)
    await expect(response.json()).resolves.toStrictEqual({
      labels: ["Attic sockets"],
    })
    expect(translate).toHaveBeenCalledWith(["Tomadas sótão"], "en")
    const unknown = { ...request, body: { ...request.body, language: "xx" } }
    const refused = await call(alice, unknown)
    expect(refused.status).toBe(400)
  })

  it("says when it is off", async () => {
    const { call } = await createHarness()
    const response = await call(alice, request)
    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toStrictEqual({
      error: translationMessages.off,
    })
  })

  it("stops at the monthly allowance, which failures don't use", async () => {
    const translate = vi
      .fn<TranslateLabels>()
      .mockResolvedValue({ status: "failed", reason: "overloaded" })
    const { call } = await createHarness(null, translate)
    const failed = await call(alice, request)
    expect(failed.status).toBe(503)
    translate.mockResolvedValue(translated)
    const codes = await Promise.all(
      Array.from({ length: translationAllowance.perUser + 1 }, async () => {
        const response = await call(alice, request)
        return response.status
      })
    )
    expect(codes.filter((code) => code === 429)).toHaveLength(1)
  })
})
