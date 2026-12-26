import { readFile, readdir } from "node:fs/promises"
import path from "node:path"

import { claudeClient, createPhotoReader } from "@workspace/photo"
import type { Photo } from "@workspace/photo"

import { costInCents } from "./models"
import type { Model } from "./models"
import { loadPhoto } from "./photo"
import { report } from "./report"
import type { Reading } from "./report"
import { expectedSchema, scoreReading } from "./score"
import type { Expected } from "./score"

type Panel = { name: string; photos: Photo[]; expected: Expected }
type Options = { folder: string; models: Model[]; runs: number }

async function loadPanels(folder: string): Promise<Panel[]> {
  const files = await readdir(folder)
  const names = files
    .filter((file) => file.endsWith(".json"))
    .map((file) => path.basename(file, ".json"))
  const panels = await Promise.all(
    names.map(async (name) => {
      const photos = [`${name}.jpg`, `${name}-labels.jpg`]
        .filter((file) => files.includes(file))
        .map(async (file) => {
          const photo = await loadPhoto(path.join(folder, file))
          return photo
        })
      const answer: unknown = JSON.parse(
        await readFile(path.join(folder, `${name}.json`), "utf8")
      )
      return {
        name,
        photos: await Promise.all(photos),
        expected: expectedSchema.parse(answer),
      }
    })
  )
  return panels
}

async function readPanel(model: Model, panel: Panel): Promise<Reading> {
  let cents = 0
  const read = createPhotoReader(claudeClient(), {
    model,
    fallback: false,
    onTokens: (tokens) => {
      cents = costInCents(model, tokens)
    },
  })
  const start = performance.now()
  const result = await read(panel.photos)
  return {
    line: `${panel.name}: ${JSON.stringify(result)}`,
    score:
      result.status === "read"
        ? scoreReading(panel.expected, result.reading)
        : null,
    cents,
    seconds: (performance.now() - start) / 1000,
  }
}

async function inTurn<T>(tasks: (() => Promise<T>)[]): Promise<T[]> {
  const [first, ...rest] = tasks
  if (!first) return []
  const result = await first()
  return [result, ...(await inTurn(rest))]
}

async function readAll(model: Model, panels: Panel[]): Promise<Reading[]> {
  const readings = await Promise.all(
    panels.map(async (panel) => {
      const reading = await readPanel(model, panel)
      return reading
    })
  )
  return readings
}

export async function scorePhotos(options: Options): Promise<string> {
  const { folder, models, runs } = options
  const panels = await loadPanels(folder)
  const reports = models.map((model) => async () => {
    const rounds = Array.from({ length: runs }, () => async () => {
      const readings = await readAll(model, panels)
      return readings
    })
    const readings = await inTurn(rounds)
    return report(model, readings.flat())
  })
  const lines = await inTurn(reports)
  return lines.join("\n\n")
}
