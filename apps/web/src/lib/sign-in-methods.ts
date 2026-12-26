const providers = ["google", "apple"] as const

export type SocialProvider = (typeof providers)[number]

const timeoutMs = 3000

export async function loadSocialProviders(): Promise<SocialProvider[]> {
  try {
    const response = await fetch("/api/sign-in-methods", {
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) return []
    const methods: unknown = await response.json()
    if (typeof methods !== "object" || methods === null) return []
    return providers.filter((name) => Reflect.get(methods, name) === true)
  } catch {
    return []
  }
}

export function socialErrorMessage(error: string | null): string | null {
  if (error === null || error === "access_denied") return null
  if (error === "account_not_linked") {
    return "This email already has an account. Continue with it here and choose the email link once. After that, you can sign in this way too."
  }
  return "That didn't work. Try again, or use your email."
}
