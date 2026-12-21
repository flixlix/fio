import { passkey } from "@better-auth/passkey"
import {
  accounts,
  passkeys,
  rateLimits,
  releaseAccountData,
  sessions,
  users,
  verifications,
} from "@workspace/db"
import type { Database } from "@workspace/db"
import { brandedEmail } from "@workspace/brand/email"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { bearer, magicLink } from "better-auth/plugins"
import { emailStatus } from "./email-status"
import type { AuthSettings } from "./settings"

export type AuthEmail = {
  to: string
  subject: string
  text: string
  html: string
}

export type AuthOptions = {
  db: Database
  settings: AuthSettings
  sendEmail: (email: AuthEmail) => Promise<void>
}

const appName = "fio"

export function passkeyRpId(baseURL: string): string {
  return new URL(baseURL).hostname.replace(/^app\./u, "")
}

function socialProviders(settings: AuthSettings) {
  return {
    ...(settings.google && { google: settings.google }),
    ...(settings.apple && {
      apple: {
        clientId: settings.apple.clientId,
        clientSecret: settings.apple.clientSecret,
        ...(settings.apple.appBundleIdentifier !== null && {
          appBundleIdentifier: settings.apple.appBundleIdentifier,
        }),
      },
    }),
  }
}

export function createAuth(options: AuthOptions) {
  const { settings } = options
  return betterAuth({
    appName,
    secret: settings.secret,
    baseURL: settings.baseURL,
    trustedOrigins: [settings.baseURL, "https://appleid.apple.com"],
    database: drizzleAdapter(options.db, {
      provider: "pg",
      usePlural: true,
      schema: {
        users,
        sessions,
        accounts,
        verifications,
        passkeys,
        rateLimits,
      },
    }),
    emailAndPassword: { enabled: settings.emailPassword },
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => {
          await releaseAccountData(options.db, user)
        },
        afterDelete: async (user) => {
          await options.sendEmail({
            to: user.email,
            ...brandedEmail(
              {
                subject: "Your fio account is deleted",
                heading: "Your account is deleted",
                paragraphs: [
                  "Your fio account and its data are deleted. Sites you shared with others stay with them.",
                ],
              },
              settings.baseURL
            ),
          })
        },
      },
    },
    rateLimit: { enabled: settings.rateLimit, storage: "database" },
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
    socialProviders: socialProviders(settings),
    plugins: [
      bearer(),
      emailStatus(),
      passkey({ rpName: appName, rpID: passkeyRpId(settings.baseURL) }),
      magicLink({
        sendMagicLink: async ({ email, url }) => {
          await options.sendEmail({
            to: email,
            ...brandedEmail(
              {
                subject: "Sign in to fio",
                heading: "Sign in to fio",
                paragraphs: [
                  "Use the button below to sign in. The link works once and expires in 5 minutes.",
                ],
                action: { label: "Sign in", url },
                note: "If you didn't ask to sign in, you can ignore this email.",
              },
              settings.baseURL
            ),
          })
        },
      }),
    ],
  })
}

export type Auth = ReturnType<typeof createAuth>

export type AuthSession = NonNullable<
  Awaited<ReturnType<Auth["api"]["getSession"]>>
>
