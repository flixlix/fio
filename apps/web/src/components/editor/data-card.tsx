import * as React from "react"

import { useEditor } from "@/lib/editor"
import { repositoryMode } from "@/lib/repository"
import { LabelsCard } from "./labels-card"
import { ShareCard } from "./share-card"
import { SignInToShareCard } from "./sign-in-to-share-card"

export function DataCard() {
  const { site } = useEditor()
  const [linkVersion, setLinkVersion] = React.useState(0)
  const onLinkCreated = React.useCallback(() => {
    setLinkVersion((count) => count + 1)
  }, [])
  return (
    <div className="flex flex-col gap-4">
      <LabelsCard site={site} onLinkCreated={onLinkCreated} />
      {repositoryMode() === "remote" ? (
        <ShareCard key={linkVersion} siteId={site.id} />
      ) : (
        <SignInToShareCard />
      )}
    </div>
  )
}
