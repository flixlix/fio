import { main } from "./main"

async function run() {
  process.exitCode = await main(process.argv.slice(2), {
    stdout: (text) => {
      process.stdout.write(text)
    },
    stderr: (text) => {
      process.stderr.write(text)
    },
  })
}

setImmediate(() => {
  void run()
})
