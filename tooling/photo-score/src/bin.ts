import { env } from "node:process"
import { scorePhotos } from "./main"

const [folder = "."] = process.argv.slice(2)
process.stdout.write(
  `${await scorePhotos(folder, env["ANTHROPIC_API_KEY"] ?? "")}\n`
)
