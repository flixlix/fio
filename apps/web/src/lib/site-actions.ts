import * as React from "react"
import { canDeleteSite } from "@workspace/core"
import { ApiError, OfflineError } from "@workspace/client"

import { track } from "@/lib/analytics"
import { authClient } from "@/lib/auth-client"
import {
  getRepository,
  remoteRepository,
  repositoryMode,
} from "@/lib/repository"

const forbidden = 403

export type SiteAccess = "delete" | "leave"

async function leaveSite(siteId: string): Promise<void> {
  const { data } = await authClient.getSession()
  if (!data) throw new Error("Sign in again to leave this site.")
  await remoteRepository().leave(siteId, data.user.id)
}

export async function removeSite(
  siteId: string,
  access: SiteAccess
): Promise<void> {
  await (access === "leave"
    ? leaveSite(siteId)
    : getRepository().remove(siteId))
  track("Site removed", { how: access })
}

export function siteActionError(error: unknown): string {
  if (error instanceof OfflineError) {
    return "Couldn't reach fio. Check your connection and try again."
  }
  if (error instanceof ApiError && error.status === forbidden) {
    return "Only an owner can do this."
  }
  if (error instanceof Error && error.message !== "") return error.message
  return "Something went wrong. Try again."
}

export function siteRemovalCopy(access: SiteAccess, name: string) {
  if (access === "leave") {
    return {
      title: `Leave ${name}?`,
      description:
        "You lose access to it on all your devices. An owner can invite you again.",
      confirm: "Leave",
      pending: "Leaving…",
    }
  }
  const where =
    repositoryMode() === "remote"
      ? "for everyone who has access, with its share links"
      : "from this device"
  return {
    title: `Delete ${name}?`,
    description: `Its panels, switches and ports are removed ${where}. This can't be undone.`,
    confirm: "Delete",
    pending: "Deleting…",
  }
}

export function useSiteAccess(siteId: string): SiteAccess {
  const [access, setAccess] = React.useState<SiteAccess>("delete")
  React.useEffect(() => {
    let live = true
    const load = async () => {
      const sites = await getRepository().list()
      const summary = sites.find((s) => s.id === siteId)
      if (live && summary && !canDeleteSite(summary)) setAccess("leave")
    }
    void load()
    return () => {
      live = false
    }
  }, [siteId])
  return access
}
