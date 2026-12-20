import { once } from "node:events"
import { existsSync } from "node:fs"
import { connect } from "node:net"
import path from "node:path"
import { setTimeout as sleep } from "node:timers/promises"

import { exitOf, freePort, spawnLogged } from "./app"

const startupMs = 60_000
const pollMs = 250
const localSecret = "fio-web-local-only-auth-secret-not-for-prod"

export type LocalDatabase = { url: string; stop: () => void }

async function listening(port: number) {
  const socket = connect(port, "127.0.0.1")
  try {
    await once(socket, "connect")
    return true
  } catch {
    return false
  } finally {
    socket.destroy()
  }
}

async function waitForPort(port: number, deadline: number): Promise<void> {
  if (await listening(port)) return
  if (Date.now() > deadline) {
    throw new Error(`Local Postgres did not open port ${String(port)}`)
  }
  await sleep(pollMs)
  await waitForPort(port, deadline)
}

export function hasLocalDatabase(root: string) {
  return existsSync(
    path.join(root, "packages", "db", "scripts", "dev-server.ts")
  )
}

export async function startDatabase(
  root: string,
  dataDir: string,
  log: string
): Promise<LocalDatabase | null> {
  if (!hasLocalDatabase(root)) return null
  const port = await freePort()
  const args = ["--filter", "@workspace/db", "dev:db", String(port), dataDir]
  const db = spawnLogged({ cwd: root, command: "pnpm", args, log })
  try {
    await Promise.race([
      waitForPort(port, Date.now() + startupMs),
      exitOf(db.child, log),
    ])
  } catch (error) {
    db.stop()
    throw error
  }
  return {
    url: `postgres://postgres@127.0.0.1:${String(port)}/postgres`,
    stop: db.stop,
  }
}

export function appEnv(database: LocalDatabase) {
  return (url: string) => ({
    DATABASE_URL: database.url,
    BETTER_AUTH_SECRET: localSecret,
    BETTER_AUTH_URL: url,
    AUTH_EMAIL_PASSWORD: "true",
  })
}
