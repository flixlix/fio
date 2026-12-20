import type { BetterAuthPlugin } from "better-auth"
import { createAuthEndpoint } from "better-auth/api"
import { z } from "zod"

export type EmailStatus = { known: boolean; password: boolean }

export function emailStatus() {
  return {
    id: "email-status",
    endpoints: {
      emailStatus: createAuthEndpoint(
        "/email-status",
        {
          method: "POST",
          body: z.object({ email: z.email() }),
        },
        async (ctx) => {
          const found = await ctx.context.internalAdapter.findUserByEmail(
            ctx.body.email.toLowerCase(),
            { includeAccounts: true }
          )
          const status: EmailStatus = {
            known: found !== null,
            password:
              found?.accounts.some((a) => a.providerId === "credential") ??
              false,
          }
          return ctx.json(status)
        }
      ),
    },
  } satisfies BetterAuthPlugin
}
