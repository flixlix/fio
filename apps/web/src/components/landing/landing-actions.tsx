import { RiArrowRightLine } from "@remixicon/react"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { appUrl } from "@/lib/hosts"

export function LandingActions({ className = "" }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex w-full flex-col gap-3 sm:w-auto sm:flex-row",
        className
      )}
    >
      <a
        href={appUrl("/setup")}
        className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")}
      >
        Map your panel
        <RiArrowRightLine data-icon="inline-end" />
      </a>
      <a
        href={appUrl("/s/demo")}
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "h-12 px-6 text-base"
        )}
      >
        Try the demo
      </a>
    </div>
  )
}
