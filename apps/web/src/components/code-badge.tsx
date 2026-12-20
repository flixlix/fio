import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

import type { Item } from "@/data/site-index"

const codeBadgeVariants = cva(
  "inline-grid shrink-0 place-items-center rounded-xl font-semibold tracking-tight whitespace-nowrap tabular-nums",
  {
    variants: {
      tone: {
        breaker: "bg-primary text-primary-foreground",
        rcd: "bg-background text-primary ring-2 ring-primary ring-inset",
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

export function itemCode(item: Item) {
  return item.type === "port" ? `P${item.n}` : item.module.code
}

export function itemTone(item: Item): CodeTone {
  return item.type === "port" ? "port" : item.module.type
}

export function CodeBadge({
  code,
  tone,
  size,
  className,
}: {
  code: string
  tone: CodeTone
  size?: VariantProps<typeof codeBadgeVariants>["size"]
  className?: string
}) {
  return (
    <span
      data-slot="code-badge"
      className={cn(codeBadgeVariants({ tone, size }), className)}
    >
      {code}
    </span>
  )
}
