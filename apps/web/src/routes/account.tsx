import * as React from "react"
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Spinner } from "@workspace/ui/components/spinner"
import { cn } from "@workspace/ui/lib/utils"
import { RiLogoutBoxRLine } from "@remixicon/react"

import { DeleteAccountDialog } from "@/components/account-delete"
import { LegalLinks } from "@/components/legal-page"
import { BrandMark } from "@/components/brand-mark"
import { signOut } from "@/lib/account"
import { authClient } from "@/lib/auth-client"

export const Route = createFileRoute("/account")({
  ssr: false,
  head: () => ({ meta: [{ title: "Account · fio" }] }),
  component: AccountPage,
})

function SignedOut() {
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-muted-foreground">
        You&apos;re not signed in. Sites are saved on this device only.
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

function SignOutCard() {
  const navigate = useNavigate()
  const [busy, setBusy] = React.useState(false)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign out</CardTitle>
        <CardDescription>
          Removes your synced sites from this device. They stay in your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          variant="outline"
          className="h-11"
          disabled={busy}
          onClick={() => {
            setBusy(true)
            void (async () => {
              await signOut()
              await navigate({ to: "/" })
            })()
          }}
        >
          {busy ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <RiLogoutBoxRLine data-icon="inline-start" />
          )}
          Sign out
        </Button>
      </CardContent>
    </Card>
  )
}

function DeleteCard() {
  const navigate = useNavigate()
  return (
    <Card>
      <CardHeader>
        <CardTitle>Delete account</CardTitle>
        <CardDescription>
          Deletes your account and every site only you are on. Sites you share
          stay with the other members. Download a site first if you want a copy.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DeleteAccountDialog
          onDeleted={async () => {
            await navigate({ to: "/" })
          }}
        />
      </CardContent>
    </Card>
  )
}

function AccountBody() {
  const { data, isPending } = authClient.useSession()
  if (isPending) return <Spinner aria-label="Loading your account" />
  if (!data) return <SignedOut />
  return (
    <div className="flex flex-col gap-4">
      <p className="truncate text-muted-foreground">
        Signed in as {data.user.email}
      </p>
      <SignOutCard />
      <DeleteCard />
    </div>
  )
}

function AccountPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col gap-8 px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <Link
        to="/"
        className="self-start rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <BrandMark alt="fio home" className="h-6 w-auto" />
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
        Account
      </h1>
      <AccountBody />
      <LegalLinks className="mt-auto border-t pt-6" />
    </main>
  )
}
