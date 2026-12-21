import { spawn } from "node:child_process"
import { once } from "node:events"
import { existsSync, mkdirSync, openSync } from "node:fs"
import { createServer } from "node:net"
import path from "node:path"
import { env as processEnv } from "node:process"
import { setTimeout as sleep } from "node:timers/promises"

const startupMs = 90_000
const pollMs = 300
const okStatus = 200

export type RunningApp = { url: string; stop: (() => void) | null }

export type Command = {
  cwd: string
  command: string
  args: readonly string[]
  env?: Record<string, string>
}

async function exitCode(
  child: ReturnType<typeof spawn>,
  event: "close" | "exit"
) {
  const args: unknown[] = await once(child, event)
  const [code] = args
  return typeof code === "number" ? code : -1
}

export async function exec({ cwd, command, args, env = {} }: Command) {
  const child = spawn(command, [...args], {
    cwd,
    env: { ...processEnv, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  })
  const output = { out: "", err: "" }
  child.stdout.on("data", (chunk) => {
    output.out += String(chunk)
  })
  child.stderr.on("data", (chunk) => {
    output.err += String(chunk)
  })
  const code = await exitCode(child, "close")
  if (code !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed (${String(code)}): ${output.err.trim().slice(-2000)}`
    )
  }
  return output.out.trim()
}

export async function sh(
  cwd: string,
  command: string,
  args: readonly string[]
) {
  const out = await exec({ cwd, command, args })
  return out
}

export async function freePort(): Promise<number> {
  const server = createServer()
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address()
  server.close()
  return typeof address === "object" && address !== null ? address.port : 0
}

async function reachable(url: string) {
  try {
    const response = await fetch(url)
    return response.status === okStatus
  } catch {
    return false
  }
}

async function waitUntilUp(url: string, deadline: number): Promise<void> {
  if (await reachable(url)) return
  if (Date.now() > deadline) throw new Error(`The app did not answer at ${url}`)
  await sleep(pollMs)
  await waitUntilUp(url, deadline)
}

export async function buildApp(root: string) {
  await exec({ cwd: root, command: "pnpm", args: ["--filter", "web", "build"] })
}

export async function exitOf(
  child: ReturnType<typeof spawn>,
  log: string
): Promise<never> {
  const code = await exitCode(child, "exit")
  throw new Error(
    `A process fio-web started exited with ${String(code)}; see ${log}`
  )
}

export type Spawned = { child: ReturnType<typeof spawn>; stop: () => void }

export function spawnLogged(command: Command & { log: string }): Spawned {
  mkdirSync(path.dirname(command.log), { recursive: true })
  const output = openSync(command.log, "a")
  const child = spawn("pnpm", [...command.args], {
    cwd: command.cwd,
    env: { ...processEnv, ...command.env },
    stdio: ["ignore", output, output],
    detached: true,
  })
  const stop = () => {
    if (child.exitCode !== null || typeof child.pid !== "number") return
    try {
      process.kill(-child.pid, "SIGTERM")
    } catch {
      child.kill("SIGTERM")
    }
  }
  return { child, stop }
}

export type ServeOptions = {
  root: string
  log: string
  env?: (url: string) => Record<string, string>
}

export async function serveApp(options: ServeOptions): Promise<RunningApp> {
  const port = await freePort()
  const url = `http://127.0.0.1:${String(port)}`
  const args = [
    "--filter",
    "web",
    "exec",
    "vp",
    "preview",
    "--port",
    String(port),
    "--host",
    "127.0.0.1",
    "--strictPort",
    "--bypass-lock",
  ]
  const env = options.env?.(url) ?? {}
  const app = spawnLogged({
    cwd: options.root,
    command: "pnpm",
    args,
    env,
    log: options.log,
  })
  try {
    await Promise.race([
      waitUntilUp(`${url}/`, Date.now() + startupMs),
      exitOf(app.child, options.log),
    ])
  } catch (error) {
    app.stop()
    throw error
  }
  return { url, stop: app.stop }
}

export async function resolveRef(root: string, ref: string) {
  const sha = await sh(root, "git", [
    "rev-parse",
    "--verify",
    `${ref}^{commit}`,
  ])
  return sha
}

export async function prepareBaseline(root: string, sha: string) {
  const dir = path.join(root, ".fio", "web", "base", sha.slice(0, 12))
  if (!existsSync(dir)) {
    await sh(root, "git", ["worktree", "add", "--detach", dir, sha])
  }
  if (!existsSync(path.join(dir, "apps", "web", "dist"))) {
    await sh(dir, "pnpm", ["install", "--frozen-lockfile", "--prefer-offline"])
    await buildApp(dir)
  }
  return dir
}
