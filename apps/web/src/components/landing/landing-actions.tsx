import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { appUrl } from "@/lib/hosts"

const PILL = "h-12 rounded-full px-6 text-base"

export function LandingActions({ className = "" }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap justify-center gap-2.5", className)}>
      <a
        href={appUrl("/setup")}
        className={cn(buttonVariants({ size: "lg" }), PILL)}
      >
        Map your panel
      </a>
      <a
        href={appUrl("/s/demo")}
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          PILL,
          "bg-background"
        )}
      >
        See a mapped home
      </a>
    </div>
  )
}
