import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { BrandMark } from "@/components/brand-mark"
import { appUrl } from "@/lib/hosts"

export function LandingNav() {
  return (
    <header className="pt-[env(safe-area-inset-top)]">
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
        <div className="ml-auto flex items-center gap-2">
          <a
            href={appUrl("/sign-in")}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "h-10 rounded-full px-3 text-muted-foreground"
            )}
          >
            Sign in
          </a>
          <a
            href={appUrl("/setup")}
            className={cn(
              buttonVariants(),
              "h-10 rounded-full bg-foreground px-4 text-background hover:bg-foreground/85"
            )}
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
    <section
      aria-labelledby="cta-title"
      className="flex flex-col items-center gap-7 px-5 pt-6 pb-32 text-center lg:pb-36"
    >
      <h2
        id="cta-title"
        className="text-4xl font-semibold tracking-[-0.04em] text-balance sm:text-6xl"
      >
        Go label your panel.
      </h2>
      <a
        href={appUrl("/setup")}
        className={cn(
          buttonVariants({ size: "lg" }),
          "h-13 rounded-full px-7 text-base"
        )}
      >
        Map your panel
      </a>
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
