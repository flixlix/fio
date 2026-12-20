import { PGlite } from "@electric-sql/pglite"
import { PGLiteSocketServer } from "@electric-sql/pglite-socket"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"

const defaultPort = "54329"
const migrationsFolder = new URL("../migrations", import.meta.url).pathname
const defaultDataDir = new URL("../.data", import.meta.url).pathname

async function main(port: number, dataDir: string): Promise<void> {
  const pglite = await PGlite.create(dataDir)
  await migrate(drizzle(pglite), { migrationsFolder })
  const server = new PGLiteSocketServer({ db: pglite, port, host: "127.0.0.1" })
  await server.start()
  process.stdout.write(
    `Local Postgres (PGlite) on postgres://postgres@127.0.0.1:${String(port)}/postgres, data in ${dataDir}\n`
  )
  const stop = async () => {
    await server.stop()
    await pglite.close()
  }
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      void stop()
    })
  }
}

const portArgument = process.argv[2] ?? defaultPort
const dataDirArgument = process.argv[3] ?? defaultDataDir
await main(Number(portArgument), dataDirArgument)
