import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

export function IPhone({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("relative h-[920px] w-[450px] shrink-0", className)}>
      <div className="absolute top-[23px] left-[24px] h-[874px] w-[402px] overflow-hidden rounded-[64px] bg-background text-foreground select-none">
        {children}
      </div>
      <img
        src="/landing/iphone-17-pro.webp"
        alt=""
        width="450"
        height="920"
        draggable={false}
        className="pointer-events-none absolute inset-0 size-full drop-shadow-[0_40px_50px_rgb(0_40_80/0.22)] select-none"
      />
    </div>
  )
}
