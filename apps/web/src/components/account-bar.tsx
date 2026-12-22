import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { authClient } from "@/lib/auth-client"
import { repositoryMode } from "@/lib/repository"

function LocalAccount() {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Homes are saved on this device only.
      </p>
      <Link
        to="/sign-in"
        className={cn(buttonVariants({ variant: "outline" }), "h-11")}
      >
        Sign in to sync
      </Link>
    </div>
  )
}

function RemoteAccount() {
  const { data, isPending } = authClient.useSession()
  if (isPending) return <div className="h-11" />
  if (!data) return <LocalAccount />
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <p className="truncate text-sm text-muted-foreground">
        Synced as {data.user.email}
      </p>
      <Link
        to="/account"
        className={cn(buttonVariants({ variant: "ghost" }), "h-11")}
      >
        Account
      </Link>
    </div>
  )
}

export function AccountBar() {
  return repositoryMode() === "remote" ? <RemoteAccount /> : <LocalAccount />
}
