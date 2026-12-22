import { RiArrowLeftLine } from "@remixicon/react"

export function BackLabel({ children }: { children: string }) {
  return (
    <>
      <RiArrowLeftLine aria-hidden className="size-4" />
      {children}
    </>
  )
}
