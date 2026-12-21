import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi"
import { planAccountDeletion } from "@workspace/db"
import { requireUser } from "./context"
import type { ApiDeps } from "./context"
import { errorResponses, json } from "./schemas"
import { status } from "./status"

const siteRefSchema = z.object({ siteId: z.string(), siteName: z.string() })

const deletionPlanSchema = z
  .object({
    deleteSites: z.array(siteRefSchema),
    handOver: z.array(siteRefSchema.extend({ toName: z.string() })),
  })
  .openapi("AccountDeletionPlan")

const deletionPlan = createRoute({
  method: "get",
  path: "/account/deletion-plan",
  tags: ["Account"],
  summary:
    "What deleting your account does to your sites; delete it through POST /api/auth/delete-user",
  responses: {
    200: json(deletionPlanSchema, "Sites deleted and sites handed over"),
    401: errorResponses[401],
  },
})

export function accountRoutes(deps: ApiDeps) {
  return new OpenAPIHono().openapi(deletionPlan, async (c) => {
    const user = requireUser(deps)
    const plan = await planAccountDeletion(deps.db, user.id)
    return c.json(
      {
        deleteSites: plan.deleteSites,
        handOver: plan.handOver.map(({ siteId, siteName, toName }) => ({
          siteId,
          siteName,
          toName,
        })),
      },
      status.ok
    )
  })
}
