import Anthropic, { AnthropicError } from "@anthropic-ai/sdk"
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod"
import { answerSchema } from "./answer"
import { cleanAnswer } from "./clean"
import type { PhotoSize } from "./clean"
import { prompt } from "./prompt"
import type { PanelReading } from "./reading"

export type Photo = PhotoSize & { data: string }

export type PhotoResult =
  | { status: "read"; reading: PanelReading }
  | { status: "no-panel" }
  | { status: "failed"; reason: string }

export type ReadPhotos = (photos: Photo[]) => Promise<PhotoResult>

const model = "claude-opus-5-6"
const maxTokens = 20_000
const timeout = 170_000

async function ask(client: Anthropic, photos: Photo[]) {
  const answer = await client.beta.messages.parse({
    model,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: prompt,
    output_config: { effort: "medium", format: zodOutputFormat(answerSchema) },
    messages: [
      {
        role: "user",
        content: [
          ...photos.map(({ data }) => ({
            type: "image" as const,
            source: {
              type: "base64" as const,
              media_type: "image/jpeg" as const,
              data,
            },
            transformations: { oversized_image: "error" as const },
          })),
          { type: "text", text: "Read this panel." },
        ],
      },
    ],
  })
  return answer
}

export function createPhotoReader(client: Anthropic): ReadPhotos {
  return async (photos) => {
    const [panel] = photos
    if (!panel) return { status: "no-panel" }
    try {
      const answer = await ask(client, photos)
      if (answer.stop_reason === "refusal") return { status: "no-panel" }
      if (answer.stop_reason !== "end_turn" || !answer.parsed_output) {
        return { status: "failed", reason: String(answer.stop_reason) }
      }
      const reading = cleanAnswer(answer.parsed_output, panel)
      return reading ? { status: "read", reading } : { status: "no-panel" }
    } catch (error) {
      if (!(error instanceof AnthropicError)) throw error
      return { status: "failed", reason: error.message }
    }
  }
}

export function claudeClient(apiKey: string): Anthropic {
  return new Anthropic({ apiKey, timeout, maxRetries: 1 })
}
