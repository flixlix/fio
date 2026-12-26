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
  APPLE_TEAM_ID: z.string().optional(),
  APPLE_KEY_ID: z.string().optional(),
  APPLE_APP_BUNDLE_ID: z.string().optional(),
})

export type AuthEnv = Partial<
  Record<keyof z.input<typeof authEnvSchema>, string>
>

export type GoogleSettings = {
  webClientId: string
  iosClientId: string | null
  clientSecret: string
}

export type AppleSettings = {
  clientId: string
  privateKey: string
  teamId: string
  keyId: string
  appBundleIdentifier: string | null
}

export type AuthSettings = {
  secret: string
  baseURL: string
  emailPassword: boolean
  rateLimit: boolean
  google: GoogleSettings | null
  apple: AppleSettings | null
}

function filled(value?: string): value is string {
  return typeof value === "string" && value !== ""
}

type ProviderEnv = {
  GOOGLE_CLIENT_ID?: string | undefined
  GOOGLE_CLIENT_SECRET?: string | undefined
  APPLE_CLIENT_ID?: string | undefined
  APPLE_CLIENT_SECRET?: string | undefined
  APPLE_TEAM_ID?: string | undefined
  APPLE_KEY_ID?: string | undefined
  APPLE_APP_BUNDLE_ID?: string | undefined
}

function googleSettings(env: ProviderEnv): GoogleSettings | null {
  const [webClientId, iosClientId] = (env.GOOGLE_CLIENT_ID ?? "")
    .split(",")
    .map((id) => id.trim())
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim()
  if (!filled(webClientId) || !filled(clientSecret)) return null
  return {
    webClientId,
    iosClientId: filled(iosClientId) ? iosClientId : null,
    clientSecret,
  }
}

function appleSettings(env: ProviderEnv): AppleSettings | null {
  const clientId = env.APPLE_CLIENT_ID
  const privateKey = env.APPLE_CLIENT_SECRET
  const teamId = env.APPLE_TEAM_ID
  const keyId = env.APPLE_KEY_ID
  if (!filled(clientId) || !filled(privateKey)) return null
  if (!filled(teamId) || !filled(keyId)) return null
  return {
    clientId,
    privateKey,
    teamId,
    keyId,
    appBundleIdentifier: filled(env.APPLE_APP_BUNDLE_ID)
      ? env.APPLE_APP_BUNDLE_ID
      : null,
  }
}

export type SignInMethods = {
  google: boolean
  googleIosClientId: string | null
  apple: boolean
  appleOnIos: boolean
}

export function signInMethods(env: ProviderEnv): SignInMethods {
  const google = googleSettings(env)
  const apple = appleSettings(env)
  return {
    google: google !== null,
    googleIosClientId: google?.iosClientId ?? null,
    apple: apple !== null,
    appleOnIos: (apple?.appBundleIdentifier ?? null) !== null,
  }
}

export function authSettingsFromEnv(env: AuthEnv): AuthSettings {
  const parsed = authEnvSchema.parse(env)
  return {
    secret: parsed.BETTER_AUTH_SECRET,
    baseURL: parsed.BETTER_AUTH_URL,
    emailPassword: parsed.AUTH_EMAIL_PASSWORD,
    rateLimit: parsed.BETTER_AUTH_URL.startsWith("https://"),
    google: googleSettings(parsed),
    apple: appleSettings(parsed),
  }
}
