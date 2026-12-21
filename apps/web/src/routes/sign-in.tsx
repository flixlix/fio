import { Link, createFileRoute } from "@tanstack/react-router"

import { BrandMark } from "@/components/brand-mark"
import { SignInForm } from "@/components/sign-in-form"

export const Route = createFileRoute("/sign-in")({
  ssr: false,
  head: () => ({ meta: [{ title: "Sign in · fio" }] }),
  component: SignIn,
})

function SignIn() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="flex justify-center">
        <Link
          to="/"
          className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandMark alt="fio home" className="h-6 w-auto" />
        </Link>
      </div>
      <div className="flex flex-1 flex-col justify-center py-10">
        <SignInForm />
      </div>
      <p className="text-center text-sm text-balance text-muted-foreground">
        By continuing you agree to the{" "}
        <Link to="/terms" className="underline underline-offset-4">
          terms
        </Link>{" "}
        and the{" "}
        <Link to="/privacy" className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </main>
  )
}
