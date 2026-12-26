import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi"
import { monthOf, returnMonthlyUse, takeMonthlyUse } from "@workspace/db"
import { panelReadingSchema } from "@workspace/photo"
import { HTTPException } from "hono/http-exception"
import { requireUser } from "./context"
import type { ApiDeps } from "./context"
import { errorResponses, errorSchema, json } from "./schemas"
import { status } from "./status"

const longestEdge = 2576
const largestPhoto = 6_000_000
const mostPhotos = 3

export const photoAllowance = { perUser: 20, everyone: 500 } as const

export const photoMessages = {
  off: "Reading photos isn’t turned on yet. Fill in the rows by hand for now.",
  used: "No photos left this month. Fill in the rows by hand for now.",
  noPanel:
    "fio couldn’t find the switches in this photo. Open the panel’s door and take it straight on, with every row in view.",
  failed: "fio couldn’t read the photo this time. Try again in a moment.",
} as const

const photoSchema = z.object({
  width: z.number().int().min(1).max(longestEdge),
  height: z.number().int().min(1).max(longestEdge),
  data: z.base64().min(1).max(largestPhoto).openapi({
    description: "A JPEG, resized to at most 2576 px and 4784 blocks of 28 px",
  }),
})

const readPanel = createRoute({
  method: "post",
  path: "/panel-readings",
  tags: ["Panel photos"],
  summary:
    "Read rows, switches, gaps and labels from a photo of a panel; nothing is stored",
  request: {
    body: {
      ...json(
        z
          .object({ photos: z.array(photoSchema).min(1).max(mostPhotos) })
          .openapi("PanelPhotos"),
        "The panel first, then closer photos or its list of labels"
      ),
      required: true,
    },
  },
  responses: {
    200: json(panelReadingSchema.openapi("PanelReading"), "What fio read"),
    400: errorResponses[400],
    401: errorResponses[401],
    422: json(errorSchema, "No panel in the photo"),
    429: json(errorSchema, "The month's allowance is used up"),
    503: json(errorSchema, "Not turned on, or Claude couldn't be reached"),
  },
})

export function photoRoutes(deps: ApiDeps) {
  return new OpenAPIHono().openapi(readPanel, async (c) => {
    const user = requireUser(deps)
    if (!deps.readPhotos) {
      throw new HTTPException(status.unavailable, {
        message: photoMessages.off,
      })
    }
    const use = {
      of: "photos",
      userId: user.id,
      month: monthOf(deps.now()),
    } as const
    if (!(await takeMonthlyUse(deps.db, use, photoAllowance))) {
      throw new HTTPException(status.tooManyRequests, {
        message: photoMessages.used,
      })
    }
    const result = await deps.readPhotos(c.req.valid("json").photos)
    if (result.status === "failed") {
      await returnMonthlyUse(deps.db, use)
      throw new HTTPException(status.unavailable, {
        message: photoMessages.failed,
      })
    }
    if (result.status === "no-panel") {
      throw new HTTPException(status.unprocessable, {
        message: photoMessages.noPanel,
      })
    }
    return c.json(result.reading, status.ok)
  })
}
