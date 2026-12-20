import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"

import type { ModuleType, SiteItem } from "@workspace/core"

export const codeBadgeVariants = cva(
  "inline-grid shrink-0 place-items-center rounded-xl font-semibold tracking-tight whitespace-nowrap tabular-nums",
  {
    variants: {
      tone: {
        breaker: "bg-primary text-primary-foreground",
        rcd: "bg-background text-foreground ring-2 ring-primary ring-inset",
        main: "bg-destructive text-background",
        other: "bg-secondary text-secondary-foreground",
        port: "bg-foreground text-background",
      },
      size: {
        sm: "h-7 min-w-9 rounded-lg px-1.5 text-xs",
        md: "h-9 min-w-11 px-2 text-sm",
        lg: "h-14 min-w-16 rounded-2xl px-3 text-xl",
      },
    },
    defaultVariants: { tone: "breaker", size: "md" },
  }
)

export type CodeTone = NonNullable<
  VariantProps<typeof codeBadgeVariants>["tone"]
>

export type CodeSize = NonNullable<
  VariantProps<typeof codeBadgeVariants>["size"]
>

export function itemTone(item: SiteItem): CodeTone {
  return item.type === "port" ? "port" : item.module.type
}

export const TYPE_BAR: Record<ModuleType, string> = {
  breaker: "bg-transparent",
  rcd: "bg-primary",
  main: "bg-destructive",
  other: "bg-transparent",
}
