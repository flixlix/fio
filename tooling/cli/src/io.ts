import { readFile } from "node:fs/promises"
import path from "node:path"
import { cwd, env, stdin } from "node:process"

export type Io = {
  stdout: (text: string) => void
  stderr: (text: string) => void
  readStdin: () => Promise<string>
  stdinIsTty: boolean
  env: Readonly<Record<string, string | undefined>>
  cwd: string
}

async function readAll(stream: AsyncIterable<unknown>) {
  const chunks: string[] = []
  for await (const chunk of stream) chunks.push(String(chunk))
  return chunks.join("")
}

export function processIo(): Io {
  stdin.setEncoding("utf8")
  return {
    stdout: (text) => {
      process.stdout.write(text)
    },
    stderr: (text) => {
      process.stderr.write(text)
    },
    readStdin: async () => {
      const text = await readAll(stdin)
      return text
    },
    stdinIsTty: stdin.isTTY,
    env,
    cwd: env["INIT_CWD"] ?? cwd(),
  }
}

export async function readInput(io: Io, source: string): Promise<string> {
  const text =
    source === "-"
      ? await io.readStdin()
      : await readFile(path.resolve(io.cwd, source), "utf8")
  return text
}
