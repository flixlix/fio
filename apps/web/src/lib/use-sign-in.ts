import { useNavigate } from "@tanstack/react-router"
import type { EmailStatus } from "@workspace/auth"
import * as React from "react"

import { track } from "@/lib/analytics"
import { authClient } from "@/lib/auth-client"
import {
  adoptLocal,
  rememberSignInStarted,
  setRepositoryMode,
} from "@/lib/repository"
import type { SocialProvider } from "@/lib/sign-in-methods"

export type SignInStatus =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "link-sent"; email: string }
  | { kind: "error"; message: string }

export type Credentials = { email: string; password: string; name: string }

function failed(message?: string): SignInStatus {
  return { kind: "error", message: message ?? "That didn't work. Try again." }
}

export function useSignIn() {
  const navigate = useNavigate()
  const [status, setStatus] = React.useState<SignInStatus>({ kind: "idle" })

  const finish = React.useCallback(async () => {
    setRepositoryMode("remote")
    await adoptLocal()
    await navigate({ to: "/" })
  }, [navigate])

  const withPassword = React.useCallback(
    async (credentials: Credentials, creating: boolean) => {
      setStatus({ kind: "busy" })
      const { error } = creating
        ? await authClient.signUp.email(credentials)
        : await authClient.signIn.email(credentials)
      if (error) {
        setStatus(failed(error.message))
        return
      }
      track(creating ? "Signed up" : "Signed in", { method: "password" })
      await finish()
    },
    [finish]
  )

  const withLink = React.useCallback(async (email: string) => {
    setStatus({ kind: "busy" })
    const { error } = await authClient.signIn.magicLink({
      email,
      callbackURL: "/",
    })
    if (error) {
      setStatus(failed(error.message))
      return
    }
    rememberSignInStarted()
    track("Sign-in link sent", {})
    setStatus({ kind: "link-sent", email })
  }, [])

  const withPasskey = React.useCallback(async () => {
    setStatus({ kind: "busy" })
    const result = await authClient.signIn.passkey()
    if (result.error) {
      setStatus(failed(result.error.message))
      return
    }
    track("Signed in", { method: "passkey" })
    await finish()
  }, [finish])

  const withSocial = React.useCallback(async (provider: SocialProvider) => {
    setStatus({ kind: "busy" })
    rememberSignInStarted()
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: "/",
      errorCallbackURL: "/sign-in",
    })
    if (error) setStatus(failed(error.message))
  }, [])

  const checkEmail = React.useCallback(
    async (email: string): Promise<EmailStatus | null> => {
      setStatus({ kind: "busy" })
      const { data } = await authClient.$fetch<EmailStatus>("/email-status", {
        method: "POST",
        body: { email },
      })
      setStatus({ kind: "idle" })
      return data
    },
    []
  )

  return {
    status,
    withPassword,
    withLink,
    withPasskey,
    withSocial,
    checkEmail,
  }
}
