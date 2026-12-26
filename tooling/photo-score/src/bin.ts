import { parseArgs } from "node:util"

import { scorePhotos } from "./main"
import { isModel, knownModels } from "./models"

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    models: { type: "string", default: "claude-opus-5-6" },
    runs: { type: "string", default: "1" },
  },
})
const names = values.models.split(",")
const models = names.filter((name) => isModel(name))
const runs = Number(values.runs)
if (models.length < names.length) {
  throw new Error(`--models takes ${knownModels().join(", ")}`)
}
if (!Number.isInteger(runs) || runs < 1) {
  throw new Error("--runs takes a whole number from 1")
}
const [folder = "."] = positionals
process.stdout.write(`${await scorePhotos({ folder, models, runs })}\n`)
