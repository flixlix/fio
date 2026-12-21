import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { appUrl, clickEvent } from "@/app-url"

const PILL =
  "h-12 rounded-full px-6 text-base transition-[translate,scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]"

export function LandingActions({ className = "" }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap justify-center gap-2.5", className)}>
      <a
        href={appUrl("/setup")}
        {...clickEvent("hero-start")}
        className={cn(buttonVariants({ size: "lg" }), PILL)}
      >
        Map your panel
      </a>
      <a
        href={appUrl("/s/demo")}
        {...clickEvent("hero-demo")}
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
