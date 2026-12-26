import type { BetterAuthOptions } from "better-auth"
import { SignJWT, importPKCS8 } from "jose"
import type { AppleSettings, AuthSettings } from "./settings"

const appleIssuer = "https://appleid.apple.com"
const appleAlgorithm = "ES256"

export async function appleClientSecret(
  settings: AppleSettings
): Promise<string> {
  const key = await importPKCS8(settings.privateKey.trim(), appleAlgorithm)
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: appleAlgorithm, kid: settings.keyId })
    .setIssuer(settings.teamId)
    .setSubject(settings.clientId)
    .setAudience(appleIssuer)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(key)
  return token
}

function appleProvider(settings: AppleSettings) {
  const { clientId, appBundleIdentifier } = settings
  return async () => {
    const audience =
      appBundleIdentifier === null
        ? [clientId]
        : [clientId, appBundleIdentifier]
    try {
      const clientSecret = await appleClientSecret(settings)
      return { clientId, clientSecret, audience }
    } catch {
      return { clientId, clientSecret: "", audience, enabled: false }
    }
  }
}

export function socialProviders(
  settings: Pick<AuthSettings, "google" | "apple">
): NonNullable<BetterAuthOptions["socialProviders"]> {
  const { google, apple } = settings
  return {
    ...(google && {
      google: {
        clientId:
          google.iosClientId === null
            ? google.webClientId
            : [google.webClientId, google.iosClientId],
        clientSecret: google.clientSecret,
        prompt: "select_account" as const,
      },
    }),
    ...(apple && { apple: appleProvider(apple) }),
  }
}
