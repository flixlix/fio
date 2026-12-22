import { cn } from "@workspace/ui/lib/utils"

export const LIST_ROW = cn(
  "flex min-h-14 items-center gap-3 px-4 py-2 outline-none",
  "hover:bg-muted focus-visible:bg-muted aria-[current=true]:bg-muted",
  "hover:[--muted-foreground:color-mix(in_oklab,var(--foreground)_75%,transparent)]",
  "focus-visible:[--muted-foreground:color-mix(in_oklab,var(--foreground)_75%,transparent)]",
  "aria-[current=true]:[--muted-foreground:color-mix(in_oklab,var(--foreground)_75%,transparent)]"
)

export const BACK_LINK = cn(
  "-ml-2 flex min-h-11 items-center gap-1 self-start rounded-xl px-2 text-sm font-medium text-muted-foreground outline-none",
  "hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
)
