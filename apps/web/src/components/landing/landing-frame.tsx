import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { BrandMark } from "@/components/brand-mark"
import { LandingActions } from "@/components/landing/landing-actions"
import { appUrl } from "@/lib/hosts"

export function LandingNav() {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 lg:px-8"
      >
        <a
          href="#top"
          className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandMark alt="fio" className="h-6 w-auto" />
        </a>
        <div className="hidden gap-6 text-sm text-muted-foreground md:flex">
          <a href="#how-it-works" className="hover:text-foreground">
            How it works
          </a>
          <a href="#features" className="hover:text-foreground">
            Features
          </a>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <a
            href={appUrl("/sign-in")}
            className={cn(buttonVariants({ variant: "ghost" }), "h-10 px-3")}
          >
            Sign in
          </a>
          <a
            href={appUrl("/setup")}
            className={cn(buttonVariants(), "h-10 px-4")}
          >
            Get started
          </a>
        </div>
      </nav>
    </header>
  )
}

export function LandingCta() {
  return (
    <section aria-labelledby="cta-title" className="border-t bg-muted/40">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-24 text-center lg:py-32">
        <h2
          id="cta-title"
          className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl"
        >
          Map it once. Never flip the wrong switch again.
        </h2>
        <p className="max-w-md text-lg text-muted-foreground">
          Start on your phone in front of the panel. No account needed.
        </p>
        <LandingActions className="justify-center" />
      </div>
    </section>
  )
}

export function LandingFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <BrandMark alt="fio" className="h-5 w-auto self-start sm:self-auto" />
        <div className="flex gap-6">
          <a href={appUrl("/s/demo")} className="hover:text-foreground">
            Demo
          </a>
          <a href={appUrl("/sign-in")} className="hover:text-foreground">
            Sign in
          </a>
        </div>
      </div>
    </footer>
  )
}
