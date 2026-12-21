import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react"
import { useNavigate } from "@tanstack/react-router"
import { useEffect } from "react"

export function PrototypeSwitcher({
  variants,
  current,
}: {
  variants: readonly { key: string; name: string }[]
  current: string
}) {
  const navigate = useNavigate()
  const index = Math.max(
    0,
    variants.findIndex((v) => v.key === current)
  )
  const go = (step: number) => {
    const next = variants[(index + step + variants.length) % variants.length]
    if (next) void navigate({ to: ".", search: { variant: next.key }, replace: true })
  }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest("input, textarea, [contenteditable]")) return
      if (event.key === "ArrowLeft") go(-1)
      if (event.key === "ArrowRight") go(1)
    }
    globalThis.addEventListener("keydown", onKey)
    return () => globalThis.removeEventListener("keydown", onKey)
  })
  const label = variants[index]
  return (
    <div className="fixed bottom-20 left-1/2 sm:bottom-4 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-neutral-950 p-1 text-sm text-white shadow-lg ring-1 ring-white/10">
      <button
        type="button"
        aria-label="Previous variant"
        onClick={() => go(-1)}
        className="grid size-8 place-items-center rounded-full hover:bg-white/10"
      >
        <RiArrowLeftSLine className="size-5" />
      </button>
      <span className="min-w-44 px-2 text-center font-medium tabular-nums">
        {label?.key} · {label?.name}
      </span>
      <button
        type="button"
        aria-label="Next variant"
        onClick={() => go(1)}
        className="grid size-8 place-items-center rounded-full hover:bg-white/10"
      >
        <RiArrowRightSLine className="size-5" />
      </button>
    </div>
  )
}
