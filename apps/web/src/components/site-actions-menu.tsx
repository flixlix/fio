import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { canDeleteSite, renameSite } from "@workspace/core"
import type { SiteSummary } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuContextTrigger,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { toast } from "@workspace/ui/components/toast"
import {
  RiDeleteBinLine,
  RiExternalLinkLine,
  RiLogoutBoxRLine,
  RiMore2Line,
  RiPencilLine,
} from "@remixicon/react"

import { RenameDialog } from "@/components/editor/rename-dialog"
import { SiteRemoveDialog } from "@/components/site-remove-dialog"
import { getRepository } from "@/lib/repository"
import { leaveSite, siteActionError } from "@/lib/site-actions"
import type { SiteAccess } from "@/lib/site-actions"

type Dialog = "rename" | "remove" | null

function SiteMenu({
  site,
  access,
  onPick,
  children,
}: {
  site: Pick<SiteSummary, "id" | "name">
  access: SiteAccess
  onPick: (dialog: Dialog) => void
  children: React.ReactNode
}) {
  const navigate = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuContextTrigger className="relative flex items-center pr-2">
        {children}
        <DropdownMenuTrigger
          render={(props) => (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Manage ${site.name}`}
              className="relative z-10 size-11 shrink-0 rounded-full"
              {...props}
            >
              <RiMore2Line />
            </Button>
          )}
        />
      </DropdownMenuContextTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuItem
            onSelect={() => {
              void navigate({ to: "/s/$siteId", params: { siteId: site.id } })
            }}
          >
            <RiExternalLinkLine />
            Open site
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              onPick("rename")
            }}
          >
            <RiPencilLine />
            Rename
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => {
            onPick("remove")
          }}
        >
          {access === "leave" ? <RiLogoutBoxRLine /> : <RiDeleteBinLine />}
          {access === "leave" ? "Leave site" : "Delete site"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function SiteActionsMenu({
  site,
  onChanged,
  children,
}: {
  site: Pick<SiteSummary, "id" | "name" | "role">
  onChanged: () => Promise<void>
  children: React.ReactNode
}) {
  const [dialog, setDialog] = React.useState<Dialog>(null)
  const access: SiteAccess = canDeleteSite(site) ? "delete" : "leave"
  const close = (open: boolean) => {
    if (!open) setDialog(null)
  }
  const rename = async (name: string) => {
    try {
      await renameSite(getRepository(), site.id, name)
      await onChanged()
    } catch (error) {
      toast.error(siteActionError(error))
    }
  }
  const remove = async () => {
    await (access === "leave"
      ? leaveSite(site.id)
      : getRepository().remove(site.id))
    await onChanged()
  }
  return (
    <>
      <SiteMenu site={site} access={access} onPick={setDialog}>
        {children}
      </SiteMenu>
      <RenameDialog
        open={dialog === "rename"}
        onOpenChange={close}
        title="Rename site"
        label="Name"
        value={site.name}
        onSubmit={(name) => {
          void rename(name)
        }}
      />
      <SiteRemoveDialog
        open={dialog === "remove"}
        onOpenChange={close}
        access={access}
        name={site.name}
        onConfirm={remove}
      />
    </>
  )
}
