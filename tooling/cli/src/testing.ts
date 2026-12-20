import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { z } from "zod"

import type { Io } from "./io"
import { main } from "./main"

type Input = { stdin?: string; tty?: boolean }

const replySchema = z.object({
  ok: z.boolean(),
  exitCode: z.number(),
  data: z.unknown().optional(),
  error: z
    .object({
      code: z.string(),
      message: z.string(),
      details: z.array(z.string()),
    })
    .optional(),
})

export type Reply = z.infer<typeof replySchema>

export type Harness = {
  dir: string
  run: (
    argv: string[],
    input?: Input
  ) => Promise<{ code: number; out: string; err: string }>
  code: (argv: string[], input?: Input) => Promise<number>
  json: (argv: string[], stdin?: string) => Promise<Reply>
  data: (argv: string[], stdin?: string) => Promise<unknown>
}

export const smallFlat = path.join(
  import.meta.dirname,
  "..",
  "scenarios",
  "small-flat.yaml"
)

function testIo(dir: string, input: Input, env: Record<string, string>) {
  const output = { out: "", err: "" }
  const io: Io = {
    stdout: (text) => {
      output.out += text
    },
    stderr: (text) => {
      output.err += text
    },
    readStdin: async () => {
      await Promise.resolve()
      return input.stdin ?? ""
    },
    stdinIsTty: input.tty ?? !("stdin" in input),
    env: { FIO_STATE_DIR: dir, FIO_NOW: "2026-02-01T00:00:00.000Z", ...env },
    cwd: dir,
  }
  return { io, output }
}

export function harness(env: Record<string, string> = {}): Harness {
  const dir = mkdtempSync(path.join(tmpdir(), "fio-cli-"))
  const run: Harness["run"] = async (argv, input = {}) => {
    const { io, output } = testIo(dir, input, env)
    const code = await main(argv, io)
    return { code, ...output }
  }
  const json: Harness["json"] = async (argv, stdin) => {
    const result = await run(
      [...argv, "--json"],
      typeof stdin === "string" ? { stdin } : {}
    )
    return replySchema.parse(JSON.parse(result.out))
  }
  return {
    dir,
    run,
    json,
    code: async (argv, input) => {
      const result = await run(argv, input)
      return result.code
    },
    data: async (argv, stdin) => {
      const reply = await json(argv, stdin)
      return reply.data
    },
  }
}
