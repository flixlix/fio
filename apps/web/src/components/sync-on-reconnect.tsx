import { useEffect } from "react"

import { remoteRepository, repositoryMode } from "@/lib/repository"

export function SyncOnReconnect() {
  useEffect(() => {
    const flush = () => {
      if (repositoryMode() === "remote") void remoteRepository().flush()
    }
    flush()
    globalThis.addEventListener("online", flush)
    return () => {
      globalThis.removeEventListener("online", flush)
    }
  }, [])
  return null
}
