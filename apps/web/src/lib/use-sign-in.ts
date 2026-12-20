import { useNavigate } from "@tanstack/react-router"
import * as React from "react"

import { authClient } from "@/lib/auth-client"
import {
  adoptLocal,
  rememberLinkSent,
  setRepositoryMode,
} from "@/lib/repository"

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
    rememberLinkSent()
    setStatus({ kind: "link-sent", email })
  }, [])

  const withPasskey = React.useCallback(async () => {
    setStatus({ kind: "busy" })
    const result = await authClient.signIn.passkey()
    if (result.error) {
      setStatus(failed(result.error.message))
      return
    }
    await finish()
  }, [finish])

  return { status, withPassword, withLink, withPasskey }
}
