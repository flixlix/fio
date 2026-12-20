import { cn } from "@workspace/ui/lib/utils"

import { codeBadgeVariants } from "@/components/code-tone"
import type { CodeSize, CodeTone } from "@/components/code-tone"

export function CodeBadge({
  code,
  tone,
  size = "md",
  className = "",
}: {
  code: string
  tone: CodeTone
  size?: CodeSize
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
