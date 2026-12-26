import type { Score } from "./score"

export type Reading = {
  line: string
  score: Score | null
  cents: number
  seconds: number
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function total(scores: Score[]): string[] {
  return [...(scores[0]?.keys() ?? [])].map((measure) => {
    const tallies = scores.map((score) => score.get(measure))
    const right = tallies.reduce((sum, tally) => sum + (tally?.right ?? 0), 0)
    const of = tallies.reduce((sum, tally) => sum + (tally?.of ?? 0), 0)
    return `${measure}: ${String(right)} of ${String(of)}`
  })
}

export function report(model: string, readings: Reading[]): string {
  if (readings.length === 0) return `${model}: no panels`
  const scores = readings
    .map(({ score }) => score)
    .filter((score) => score !== null)
  const cents = mean(readings.map((reading) => reading.cents))
  const seconds = mean(readings.map((reading) => reading.seconds))
  return [
    `# ${model}`,
    ...readings.map(({ line }) => line),
    `${String(scores.length)} of ${String(readings.length)} readings came back`,
    ...total(scores),
    `cost per reading: ${cents.toFixed(2)} cents`,
    `time per reading: ${seconds.toFixed(0)} seconds`,
  ].join("\n")
}
