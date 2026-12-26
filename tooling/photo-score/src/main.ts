import { readFile, readdir } from "node:fs/promises"
import path from "node:path"

import { claudeClient, createPhotoReader } from "@workspace/photo"
import type { Photo, ReadPhotos } from "@workspace/photo"
import sharp from "sharp"

import { fittedSize } from "./photo-size"
import { expectedSchema, scoreReading } from "./score"
import type { Score } from "./score"

const quality = 85

async function load(file: string): Promise<Photo> {
  const upright = await sharp(file).rotate().toBuffer()
  const size = fittedSize(await sharp(upright).metadata())
  const jpeg = await sharp(upright)
    .resize(size.width, size.height, { fit: "fill" })
    .jpeg({ quality })
    .toBuffer()
  return { ...size, data: jpeg.toString("base64") }
}

type Outcome = { line: string; score: Score | null }

async function scorePanel(
  read: ReadPhotos,
  answerFile: string,
  photoFiles: string[]
): Promise<Outcome> {
  const photos = await Promise.all(
    photoFiles.map(async (file) => {
      const photo = await load(file)
      return photo
    })
  )
  const result = await read(photos)
  const line = `${path.basename(answerFile)}: ${JSON.stringify(result)}`
  if (result.status !== "read") return { line, score: null }
  const answer: unknown = JSON.parse(await readFile(answerFile, "utf8"))
  return {
    line,
    score: scoreReading(expectedSchema.parse(answer), result.reading),
  }
}

function total(scores: Score[]): string[] {
  return [...(scores[0]?.keys() ?? [])].map((measure) => {
    const tallies = scores.map((score) => score.get(measure))
    const right = tallies.reduce((sum, tally) => sum + (tally?.right ?? 0), 0)
    const of = tallies.reduce((sum, tally) => sum + (tally?.of ?? 0), 0)
    return `${measure}: ${String(right)} of ${String(of)}`
  })
}

export async function scorePhotos(
  folder: string,
  apiKey: string
): Promise<string> {
  const files = await readdir(folder)
  const read = createPhotoReader(claudeClient(apiKey))
  const names = files
    .filter((file) => file.endsWith(".json"))
    .map((file) => path.basename(file, ".json"))
  const outcomes = await Promise.all(
    names.map(async (name) => {
      const photos = [`${name}.jpg`, `${name}-labels.jpg`]
        .filter((file) => files.includes(file))
        .map((file) => path.join(folder, file))
      const outcome = await scorePanel(
        read,
        path.join(folder, `${name}.json`),
        photos
      )
      return outcome
    })
  )
  const scores = outcomes
    .map(({ score }) => score)
    .filter((score) => score !== null)
  return [
    ...outcomes.map(({ line }) => line),
    `${String(scores.length)} of ${String(names.length)} panels read`,
    ...total(scores),
  ].join("\n")
}
