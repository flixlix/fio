import { Link, createFileRoute } from "@tanstack/react-router"

import abstractImage from "@/assets/sign-in-abstract.webp"

import { BrandMark } from "@/components/brand-mark"
import { SignInForm } from "@/components/sign-in-form"
import { DemoPanelRow } from "@/components/demo-panel-row"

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
          <div className="flex w-full max-w-xs flex-col gap-8">
            <div aria-hidden className="md:hidden">
              <DemoPanelRow />
            </div>
            <SignInForm />
          </div>
        </div>
      </main>
      <div className="relative hidden bg-muted md:block">
        <img
          src={abstractImage}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    </div>
  )
}
