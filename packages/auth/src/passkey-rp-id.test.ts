import { describe, expect, it } from "vite-plus/test"

import { passkeyRpId } from "./auth"

describe(passkeyRpId, () => {
  it("keeps passkeys on the landing domain when the app moves to app.*", () => {
    expect(passkeyRpId("https://app.fio.luca-felix.com")).toBe(
      "fio.luca-felix.com"
    )
  })

  it("uses the host as is everywhere else", () => {
    expect(passkeyRpId("https://pr-7-fio-preview.example.workers.dev")).toBe(
      "pr-7-fio-preview.example.workers.dev"
    )
    expect(passkeyRpId("http://localhost:3000")).toBe("localhost")
  })
})
