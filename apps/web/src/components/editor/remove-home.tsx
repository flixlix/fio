import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { RiDeleteBinLine, RiLogoutBoxRLine } from "@remixicon/react"

import { SiteRemoveDialog } from "@/components/site-remove-dialog"
import { useEditor } from "@/lib/editor"
import { removeSite, useSiteAccess } from "@/lib/site-actions"

export function RemoveHome() {
  const { site, discard } = useEditor()
  const navigate = useNavigate()
  const access = useSiteAccess(site.id)
  const [open, setOpen] = React.useState(false)
  const leaving = access === "leave"
  const Icon = leaving ? RiLogoutBoxRLine : RiDeleteBinLine
  const remove = async () => {
    await removeSite(site.id, access)
    discard()
    await navigate({ to: "/" })
  }
  return (
    <>
      <Button
        variant="destructive"
        className="self-start"
        onClick={() => {
          setOpen(true)
        }}
      >
        <Icon data-icon="inline-start" />
        {leaving ? "Leave this home" : "Delete this home"}
      </Button>
      <SiteRemoveDialog
        open={open}
        onOpenChange={setOpen}
        access={access}
        name={site.name}
        onConfirm={remove}
      />
    </>
  )
}
