import Anthropic from "@anthropic-ai/sdk"
import { describe, expect, it } from "vite-plus/test"
import { createLabelTranslator } from "./translate"

type Reply = { labels: { number: number; text: string }[]; status?: number }

function translatorFor(reply: Reply) {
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
          model: "claude-haiku-5-5",
          content: [
            { type: "text", text: JSON.stringify({ labels: reply.labels }) },
          ],
          stop_reason: "end_turn",
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        },
        { status: reply.status ?? 200 }
      )
    },
  })
  return { translate: createLabelTranslator(client), bodies }
}

describe("translating labels with Claude", () => {
  it("asks once for a repeated label and puts every answer in its place", async () => {
    const { translate, bodies } = translatorFor({
      labels: [
        { number: 2, text: "Office lights" },
        { number: 1, text: "Spare" },
      ],
    })
    await expect(
      translate(["Reserva", "iluminação escritório", "Reserva"], "en")
    ).resolves.toStrictEqual({
      status: "translated",
      labels: ["Spare", "Office lights", "Spare"],
    })
    expect(bodies[0]?.match(/Reserva/gu)).toHaveLength(1)
    expect(bodies[0]).toContain("Translate into English")
  })

  it("fails rather than leave a label out", async () => {
    const missing = translatorFor({ labels: [{ number: 1, text: "Spare" }] })
    await expect(
      missing.translate(["Reserva", "Sotão"], "en")
    ).resolves.toMatchObject({ status: "failed" })
    const empty = translatorFor({ labels: [{ number: 1, text: " " }] })
    await expect(empty.translate(["Reserva"], "en")).resolves.toMatchObject({
      status: "failed",
    })
    const down = translatorFor({ labels: [], status: 529 })
    await expect(down.translate(["Reserva"], "en")).resolves.toMatchObject({
      status: "failed",
    })
  })
})
