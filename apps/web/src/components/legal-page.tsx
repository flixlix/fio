import { Link } from "@tanstack/react-router"
import { cn } from "@workspace/ui/lib/utils"

import { BrandMark } from "@/components/brand-mark"
import { legal } from "@/lib/legal"

const pages = [
  { to: "/privacy", label: "Privacy" },
  { to: "/legal", label: "Legal notice" },
  { to: "/terms", label: "Terms" },
] as const

export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav
      aria-label="Legal"
      className={cn(
        "flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground",
        className
      )}
    >
      {pages.map((page) => (
        <Link
          key={page.to}
          to={page.to}
          className="rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {page.label}
        </Link>
      ))}
    </nav>
  )
}

export function LegalSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="flex flex-col gap-3 leading-relaxed text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </section>
  )
}

export function ContactEmail() {
  return <a href={`mailto:${legal.email}`}>{legal.email}</a>
}

export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string
  intro: string
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-10 px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <Link
        to="/"
        className="self-start rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <BrandMark alt="fio home" className="h-6 w-auto" />
      </Link>
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance lg:text-4xl">
          {title}
        </h1>
        <p className="text-lg text-pretty text-muted-foreground">{intro}</p>
        <p className="text-sm text-muted-foreground">
          Last updated {legal.updated}
        </p>
      </header>
      {children}
      <footer className="mt-auto border-t pt-6">
        <LegalLinks />
      </footer>
    </main>
  )
}
