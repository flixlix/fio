import type { BetterAuthPlugin } from "better-auth"
import { createAuthEndpoint } from "better-auth/api"
import { z } from "zod"

export type EmailStatus = { known: boolean }

const path = "/email-status"

export function emailStatus() {
  return {
    id: "email-status",
    endpoints: {
      emailStatus: createAuthEndpoint(
        path,
        {
          method: "POST",
          body: z.object({ email: z.email() }),
        },
        async (ctx) => {
          const found = await ctx.context.internalAdapter.findUserByEmail(
            ctx.body.email.toLowerCase()
          )
          const status: EmailStatus = { known: found !== null }
          return ctx.json(status)
        }
      ),
    },
    rateLimit: [{ window: 60, max: 5, pathMatcher: (p: string) => p === path }],
  } satisfies BetterAuthPlugin
}
