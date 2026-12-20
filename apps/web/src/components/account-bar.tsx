import { Link, useRouter } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { authClient } from "@/lib/auth-client"
import { repositoryMode, setRepositoryMode } from "@/lib/repository"

function LocalAccount() {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Sites are saved on this device only.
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
  const router = useRouter()
  const { data, isPending } = authClient.useSession()
  if (isPending) return <div className="h-11" />
  if (!data) return <LocalAccount />
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <p className="truncate text-sm text-muted-foreground">
        Synced as {data.user.email}
      </p>
      <Button
        variant="ghost"
        className="h-11"
        onClick={() => {
          void (async () => {
            await authClient.signOut()
            setRepositoryMode("local")
            await router.invalidate()
          })()
        }}
      >
        Sign out
      </Button>
    </div>
  )
}

export function AccountBar() {
  return repositoryMode() === "remote" ? <RemoteAccount /> : <LocalAccount />
}
