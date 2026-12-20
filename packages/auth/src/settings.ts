import { z } from "zod"

const enabled = z
  .string()
  .optional()
  .transform((value) => value === "true")

const minimumSecretLength = 32

export const authEnvSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(minimumSecretLength),
  BETTER_AUTH_URL: z.url(),
  AUTH_EMAIL_PASSWORD: enabled,
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  APPLE_CLIENT_ID: z.string().optional(),
  APPLE_CLIENT_SECRET: z.string().optional(),
  APPLE_APP_BUNDLE_ID: z.string().optional(),
})

export type AuthEnv = Partial<
  Record<keyof z.input<typeof authEnvSchema>, string>
>

export type OAuthClient = { clientId: string; clientSecret: string }

export type AuthSettings = {
  secret: string
  baseURL: string
  emailPassword: boolean
  rateLimit: boolean
  google: OAuthClient | null
  apple: (OAuthClient & { appBundleIdentifier: string | null }) | null
}

function filled(value?: string): value is string {
  return typeof value === "string" && value !== ""
}

function client(id?: string, secret?: string): OAuthClient | null {
  return filled(id) && filled(secret)
    ? { clientId: id, clientSecret: secret }
    : null
}

export function authSettingsFromEnv(env: AuthEnv): AuthSettings {
  const parsed = authEnvSchema.parse(env)
  const apple = client(parsed.APPLE_CLIENT_ID, parsed.APPLE_CLIENT_SECRET)
  return {
    secret: parsed.BETTER_AUTH_SECRET,
    baseURL: parsed.BETTER_AUTH_URL,
    emailPassword: parsed.AUTH_EMAIL_PASSWORD,
    rateLimit: parsed.BETTER_AUTH_URL.startsWith("https://"),
    google: client(parsed.GOOGLE_CLIENT_ID, parsed.GOOGLE_CLIENT_SECRET),
    apple: apple && {
      ...apple,
      appBundleIdentifier: parsed.APPLE_APP_BUNDLE_ID ?? null,
    },
  }
}
