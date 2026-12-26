import type { Tokens } from "@workspace/photo"

const dollarsPerMillion = {
  "claude-opus-5-6": { input: 4, output: 20 },
  "claude-sonnet-5-6": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
}

export type Model = keyof typeof dollarsPerMillion

export function isModel(name: string): name is Model {
  return Object.hasOwn(dollarsPerMillion, name)
}

export function knownModels(): string[] {
  return Object.keys(dollarsPerMillion)
}

export function costInCents(model: Model, tokens: Tokens): number {
  const price = dollarsPerMillion[model]
  const dollars =
    (tokens.input * price.input + tokens.output * price.output) / 1_000_000
  return dollars * 100
}
