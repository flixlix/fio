import { Link, createFileRoute } from "@tanstack/react-router"

import { SignInForm } from "@/components/sign-in-form"

export const Route = createFileRoute("/sign-in")({
  ssr: false,
  head: () => ({ meta: [{ title: "Sign in · fio" }] }),
  component: SignIn,
})

function SignIn() {
  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col gap-8 px-4 pt-[max(3rem,env(safe-area-inset-top))] pb-10">
      <div className="flex flex-col gap-2">
        <Link to="/" className="font-semibold tracking-tight">
          fio
        </Link>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance">
          Sign in to sync
        </h1>
        <p className="text-pretty text-muted-foreground">
          Your sites are saved to your account and work on every device, even
          without signal once opened.
        </p>
      </div>
      <SignInForm />
    </main>
  )
}
