import type { PhotoResult, ReadPhotos } from "@workspace/photo"
import { describe, expect, it, vi } from "vite-plus/test"
import { photoAllowance, photoMessages } from "./routes-photos"
import { alice, bob, createHarness } from "./testing"

const pgliteTestTimeout = 30_000

const reading = {
  slotsPerRow: 12,
  rows: [
    {
      left: 0.1,
      top: 0.1,
      right: 0.9,
      bottom: 0.3,
      switches: [
        {
          slots: 2,
          gap: 1,
          type: "rcd" as const,
          rating: "40A 30mA",
          label: "",
          unsure: ["label" as const],
          left: 0.2,
          right: 0.3,
        },
      ],
    },
  ],
}

const request = {
  method: "POST",
  path: "/panel-readings",
  body: { photos: [{ width: 2000, height: 1500, data: "anBlZw==" }] },
}

function answering(result: PhotoResult) {
  return vi.fn<ReadPhotos>().mockResolvedValue(result)
}

describe("reading a panel photo", { timeout: pgliteTestTimeout }, () => {
  it("returns the reading to a signed-in user only", async () => {
    const read = answering({ status: "read", reading })
    const { call } = await createHarness(read)
    const signedOut = await call(null, request)
    expect(signedOut.status).toBe(401)
    expect(read).not.toHaveBeenCalled()
    const response = await call(alice, request)
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toStrictEqual(reading)
  })

  it("says when it is off", async () => {
    const off = await createHarness()
    const unavailable = await off.call(alice, request)
    expect(unavailable.status).toBe(503)
    await expect(unavailable.json()).resolves.toStrictEqual({
      error: photoMessages.off,
    })
  })

  it("says so when there is no panel in the photo", async () => {
    const { call } = await createHarness(answering({ status: "no-panel" }))
    const missing = await call(alice, request)
    expect(missing.status).toBe(422)
  })

  it("stops at the monthly allowance, which failed readings don't use", async () => {
    const read = answering({ status: "failed", reason: "overloaded" })
    const { call } = await createHarness(read)
    const failed = await call(alice, request)
    expect(failed.status).toBe(503)
    read.mockResolvedValue({ status: "read", reading })
    const all = await Promise.all(
      Array.from({ length: photoAllowance.perUser + 1 }, async () => {
        const response = await call(alice, request)
        return response.status
      })
    )
    expect(all.filter((code) => code === 429)).toHaveLength(1)
    const other = await call(bob, request)
    expect(other.status).toBe(200)
  })
})
