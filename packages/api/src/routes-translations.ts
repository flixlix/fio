import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi"
import { limits } from "@workspace/core"
import { monthOf, returnMonthlyUse, takeMonthlyUse } from "@workspace/db"
import { languageCodes } from "@workspace/translate"
import { HTTPException } from "hono/http-exception"
import { requireUser } from "./context"
import type { ApiDeps } from "./context"
import { errorResponses, errorSchema, json } from "./schemas"
import { status } from "./status"

const mostLabels = 400

export const translationAllowance = { perUser: 50, everyone: 5000 } as const

export const translationMessages = {
  off: "Translating isn’t turned on yet.",
  used: "No translations left this month.",
  failed: "fio couldn’t translate the labels this time. Try again in a moment.",
} as const

const labelsSchema = z
  .array(z.string().trim().min(1).max(limits.text))
  .min(1)
  .max(mostLabels)

const translatedSchema = z
  .object({ labels: z.array(z.string()) })
  .openapi("TranslatedLabels")

const translateLabels = createRoute({
  method: "post",
  path: "/label-translations",
  tags: ["Labels"],
  summary: "Translate labels, in the order they came; nothing is stored",
  request: {
    body: {
      ...json(
        z
          .object({ language: z.enum(languageCodes), labels: labelsSchema })
          .openapi("LabelsToTranslate"),
        "The labels and the language to translate them into"
      ),
      required: true,
    },
  },
  responses: {
    200: json(translatedSchema, "The translated labels"),
    400: errorResponses[400],
    401: errorResponses[401],
    429: json(errorSchema, "The month's allowance is used up"),
    503: json(errorSchema, "Not turned on, or Claude couldn't be reached"),
  },
})

export function translationRoutes(deps: ApiDeps) {
  return new OpenAPIHono().openapi(translateLabels, async (c) => {
    const user = requireUser(deps)
    if (!deps.translateLabels) {
      throw new HTTPException(status.unavailable, {
        message: translationMessages.off,
      })
    }
    const use = {
      of: "translations",
      userId: user.id,
      month: monthOf(deps.now()),
    } as const
    if (!(await takeMonthlyUse(deps.db, use, translationAllowance))) {
      throw new HTTPException(status.tooManyRequests, {
        message: translationMessages.used,
      })
    }
    const { labels, language } = c.req.valid("json")
    const result = await deps.translateLabels(labels, language)
    if (result.status === "failed") {
      await returnMonthlyUse(deps.db, use)
      throw new HTTPException(status.unavailable, {
        message: translationMessages.failed,
      })
    }
    return c.json({ labels: result.labels }, status.ok)
  })
}
