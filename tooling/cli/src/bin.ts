import { processIo } from "./io"
import { main } from "./main"

async function run() {
  process.exitCode = await main(process.argv.slice(2), processIo())
}

setImmediate(() => {
  void run()
})
