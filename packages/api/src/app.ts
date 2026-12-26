import { OpenAPIHono } from "@hono/zod-openapi"
import { SiteNotFoundError } from "@workspace/core"
import { SiteWriteConflictError } from "@workspace/db"
import { HTTPException } from "hono/http-exception"
import type { ApiDeps } from "./context"
import { accountRoutes } from "./routes-account"
import { memberRoutes } from "./routes-members"
import { opsRoutes } from "./routes-ops"
import { photoRoutes } from "./routes-photos"
import { shareLinkRoutes } from "./routes-share-links"
import { siteRoutes } from "./routes-sites"
import { translationRoutes } from "./routes-translations"
import { status } from "./status"

export const apiBasePath = "/api/v1"

export const apiInfo = {
  openapi: "3.1.0",
  info: {
    title: "fio API",
    version: "1.0.0",
    description:
      "Sites, edits as ops, members and share links. Sign in through /api/auth; native apps send Authorization: Bearer <token>.",
  },
} as const

function errorStatus(error: unknown) {
  if (error instanceof HTTPException) return error.status
  if (error instanceof SiteNotFoundError) return status.notFound
  if (error instanceof SiteWriteConflictError) return status.conflict
  return status.serverError
}

export function createApi(deps: ApiDeps) {
  const app = new OpenAPIHono().basePath(apiBasePath)
  app.onError((failure, c) => {
    const code = errorStatus(failure)
    const message =
      code === status.serverError ? "Something went wrong" : failure.message
    return c.json({ error: message }, code)
  })
  app.route("/", siteRoutes(deps))
  app.route("/", opsRoutes(deps))
  app.route("/", shareLinkRoutes(deps))
  app.route("/", memberRoutes(deps))
  app.route("/", accountRoutes(deps))
  app.route("/", photoRoutes(deps))
  app.route("/", translationRoutes(deps))
  app.doc31("/openapi.json", apiInfo)
  return app
}

export type Api = ReturnType<typeof createApi>
