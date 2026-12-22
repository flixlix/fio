import { z } from "zod"

import { track } from "@/lib/analytics"
import { authClient } from "@/lib/auth-client"
import { flushAccountEdits, forgetAccount } from "@/lib/repository"

const siteRefSchema = z.object({ siteId: z.string(), siteName: z.string() })

const deletionPlanSchema = z.object({
  deleteSites: z.array(siteRefSchema),
  handOver: z.array(siteRefSchema.extend({ toName: z.string() })),
})

export type DeletionPlan = z.infer<typeof deletionPlanSchema>

export type DeleteOutcome = "deleted" | "sign-in-again" | "failed"

export async function fetchDeletionPlan(): Promise<DeletionPlan> {
  const response = await fetch("/api/v1/account/deletion-plan", {
    credentials: "same-origin",
  })
  if (!response.ok) throw new Error("Couldn't load your homes")
  return deletionPlanSchema.parse(await response.json())
}

export async function signOut(): Promise<void> {
  await flushAccountEdits()
  await authClient.signOut()
  forgetAccount()
  track("Signed out", {})
}

export async function deleteAccount(): Promise<DeleteOutcome> {
  const { error } = await authClient.deleteUser()
  if (error) {
    return error.code === "SESSION_EXPIRED" ? "sign-in-again" : "failed"
  }
  forgetAccount()
  track("Account deleted", {})
  return "deleted"
}
