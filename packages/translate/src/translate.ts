import Anthropic, { AnthropicError } from "@anthropic-ai/sdk"
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod"
import { limits } from "@workspace/core"
import { z } from "zod"
import { languages } from "./languages"
import type { Language } from "./languages"
import { prompt } from "./prompt"

export type TranslationResult =
  | { status: "translated"; labels: string[] }
  | { status: "failed"; reason: string }

export type TranslateLabels = (
  labels: string[],
  language: Language
) => Promise<TranslationResult>

const model = "claude-haiku-5-5"
const maxTokens = 16_000
const timeout = 60_000

const answerSchema = z.object({
  labels: z.array(z.object({ number: z.number().int(), text: z.string() })),
})

type Answer = z.infer<typeof answerSchema>

function inOrder(labels: string[], answer: Answer): string[] | null {
  const texts = new Map(answer.labels.map((l) => [l.number, l.text.trim()]))
  const translated = labels.map((_, index) => texts.get(index + 1) ?? "")
  const complete = translated.every(
    (text) => text !== "" && text.length <= limits.text
  )
  return complete ? translated : null
}

export function createLabelTranslator(client: Anthropic): TranslateLabels {
  return async (labels, language) => {
    const unique = [...new Set(labels)]
    const list = unique.map((label, i) => ({ number: i + 1, text: label }))
    try {
      const answer = await client.messages.parse({
        model,
        max_tokens: maxTokens,
        system: prompt,
        output_config: { effort: "low", format: zodOutputFormat(answerSchema) },
        messages: [
          {
            role: "user",
            content: `Translate into ${languages[language]}:\n${JSON.stringify(list)}`,
          },
        ],
      })
      if (answer.stop_reason !== "end_turn" || !answer.parsed_output) {
        return { status: "failed", reason: String(answer.stop_reason) }
      }
      const translated = inOrder(unique, answer.parsed_output)
      if (!translated) return { status: "failed", reason: "labels missing" }
      const byLabel = new Map(unique.map((label, i) => [label, translated[i]]))
      return {
        status: "translated",
        labels: labels.map((label) => byLabel.get(label) ?? label),
      }
    } catch (error) {
      if (!(error instanceof AnthropicError)) throw error
      return { status: "failed", reason: error.message }
    }
  }
}

export function labelTranslatorFor(apiKey: string): TranslateLabels {
  return createLabelTranslator(
    new Anthropic({ apiKey, timeout, maxRetries: 1 })
  )
}
