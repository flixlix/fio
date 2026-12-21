import { Link } from "@tanstack/react-router"
import { cn } from "@workspace/ui/lib/utils"

import { BrandMark } from "@/components/brand-mark"

const steps = ["Your panel", "What's different", "Ready"] as const

export function SetupHeader({
  siteName,
  current,
}: {
  siteName: string
  current: number
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-background px-4 py-3 sm:px-10">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link to="/" className="shrink-0">
          <BrandMark alt="fio" className="h-5 w-auto" />
        </Link>
        <span aria-hidden className="text-muted-foreground">
          /
        </span>
        <span className="truncate text-sm font-medium">
          {siteName.trim() || "New site"}
        </span>
      </div>
      <ol className="order-last flex w-full gap-5 text-sm text-muted-foreground sm:order-none sm:w-auto">
        {steps.map((step, i) => (
          <li
            key={step}
            aria-current={i === current && "step"}
            className={cn(i === current && "font-medium text-foreground")}
          >
            {i + 1} · {step}
          </li>
        ))}
      </ol>
      <Link
        to="/"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        {current === 2 ? "Done" : "Cancel"}
      </Link>
    </header>
  )
}
