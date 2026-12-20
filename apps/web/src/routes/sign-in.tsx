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
    <div className="grid min-h-svh md:grid-cols-2">
      <main className="flex flex-col gap-4 px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 md:p-10">
        <div className="flex justify-center md:justify-start">
          <Link to="/" className="rounded-md">
            <BrandMark variant="lockup" alt="fio home" className="h-7 w-auto" />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs">
            <SignInForm />
          </div>
        </div>
      </main>
      <div className="relative hidden items-center justify-center bg-muted md:flex">
        <BrandMark variant="logomark" alt="" className="size-40" />
      </div>
    </div>
  )
}
