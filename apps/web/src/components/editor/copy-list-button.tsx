import { buildSiteIndex, siteText } from "@workspace/core"
import type { Site } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/toast"
import { RiClipboardLine } from "@remixicon/react"

async function copyList(site: Site) {
  try {
    await navigator.clipboard.writeText(siteText(buildSiteIndex(site)))
    toast.success("List copied")
  } catch {
    toast.error("Couldn't copy the list.")
  }
}

export function CopyListButton({ site }: { site: Site }) {
  return (
    <Button
      variant="outline"
      onClick={() => {
        void copyList(site)
      }}
    >
      <RiClipboardLine data-icon="inline-start" />
      Copy the list as text
    </Button>
  )
}
