import { createServer } from "node:http"
import type { IncomingMessage, ServerResponse } from "node:http"

import { createMemoryRepository, opsSchema, parseSite } from "@workspace/core"
import type { SiteRepository } from "@workspace/core"
import { z } from "zod"

const applyInputSchema = z.object({
  baseVersion: z.number(),
  ops: opsSchema,
  clientMutationId: z.string(),
})

type Handler = (body: unknown, id: string) => Promise<[number, unknown]>

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: string[] = []
  for await (const chunk of request) chunks.push(String(chunk))
  const text = chunks.join("")
  return text === "" ? null : JSON.parse(text)
}

function routes(repository: SiteRepository): Record<string, Handler> {
  return {
    "GET list": async () => [200, { sites: await repository.list() }],
    "GET site": async (_, id) => {
      const site = await repository.get(id)
      return site ? [200, { site }] : [404, { error: "not found" }]
    },
    "PUT site": async (body) => [
      200,
      { site: await repository.save(parseSite(body)) },
    ],
    "DELETE site": async (_, id) => {
      await repository.remove(id)
      return [204, null]
    },
    "POST ops": async (body, id) => {
      const result = await repository.applyOps(id, applyInputSchema.parse(body))
      return "conflict" in result ? [409, result] : [200, result]
    },
  }
}

function routeOf(method: string, url: string) {
  const match = /^\/api\/v1\/sites(?:\/(?<id>[^/]+))?(?<ops>\/ops)?$/u.exec(url)
  if (!match?.groups) return null
  const id = decodeURIComponent(match.groups["id"] ?? "")
  if (typeof match.groups["ops"] === "string") {
    return { key: `${method} ops`, id }
  }
  return { key: `${method} ${id === "" ? "list" : "site"}`, id }
}

export type FakeApi = { url: string; close: () => void }

export async function startFakeApi(): Promise<FakeApi> {
  const handlers = routes(createMemoryRepository())
  const server = createServer(
    (request: IncomingMessage, response: ServerResponse) => {
      const route = routeOf(request.method ?? "GET", request.url ?? "/")
      const handler = route ? handlers[route.key] : null
      const reply = async () => {
        const [status, body] = handler
          ? await handler(await readBody(request), route?.id ?? "")
          : [404, { error: "no route" }]
        response.writeHead(status, { "content-type": "application/json" })
        response.end(body === null ? "" : JSON.stringify(body))
      }
      void reply()
    }
  )
  const { promise, resolve } = Promise.withResolvers<null>()
  server.listen(0, "127.0.0.1", () => {
    resolve(null)
  })
  await promise
  const address = server.address()
  const port =
    typeof address === "object" && address !== null ? address.port : 0
  return {
    url: `http://127.0.0.1:${String(port)}`,
    close: () => {
      server.close()
    },
  }
}

export async function withFakeApi(test: (url: string) => Promise<void>) {
  const api = await startFakeApi()
  try {
    await test(api.url)
  } finally {
    api.close()
  }
}
