import Anthropic from "@anthropic-ai/sdk"
import { describe, expect, it } from "vite-plus/test"
import { createPhotoReader } from "./read"
import { device, panelAnswer, photoSize, railRow } from "./testing"

const photo = { ...photoSize, data: "anBlZw==" }

type Reply = { stop_reason: string; text: string; status?: number }

function readerFor(reply: Reply) {
  const bodies: string[] = []
  const client = new Anthropic({
    apiKey: "test",
    maxRetries: 0,
    fetch: async (_url, init) => {
      await Promise.resolve()
      bodies.push(typeof init?.body === "string" ? init.body : "")
      return Response.json(
        {
          id: "msg_1",
          type: "message",
          role: "assistant",
          model: "claude-opus-5-6",
          content: [{ type: "text", text: reply.text }],
          stop_reason: reply.stop_reason,
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        },
        { status: reply.status ?? 200 }
      )
    },
  })
  return { read: createPhotoReader(client), bodies }
}

const good = JSON.stringify(panelAnswer([railRow(0, [device(0, 1)])]))

describe("reading a photo with Claude", () => {
  it("sends every photo and returns the cleaned reading", async () => {
    const { read, bodies } = readerFor({ stop_reason: "end_turn", text: good })
    await expect(read([photo, photo])).resolves.toMatchObject({
      status: "read",
      reading: { slotsPerRow: 12, rows: [{ switches: [{ slots: 1 }] }] },
    })
    expect(bodies[0]?.match(/image\/jpeg/gu)).toHaveLength(2)
  })

  it("tells a photo without a panel from a failed reading", async () => {
    const empty = JSON.stringify({ isPanel: false, rows: [] })
    const none = readerFor({ stop_reason: "end_turn", text: empty })
    await expect(none.read([photo])).resolves.toStrictEqual({
      status: "no-panel",
    })
    const cut = readerFor({
      stop_reason: "max_tokens",
      text: good.slice(0, 40),
    })
    await expect(cut.read([photo])).resolves.toMatchObject({ status: "failed" })
    const down = readerFor({ stop_reason: "", text: "", status: 529 })
    await expect(down.read([photo])).resolves.toMatchObject({
      status: "failed",
    })
  })
})
