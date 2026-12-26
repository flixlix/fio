import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

function useQrShape(text: string) {
  const [shape, setShape] = React.useState<{
    total: number
    path: string
  } | null>(null)
  React.useEffect(() => {
    let live = true
    const load = async () => {
      const { qrShape } = await import("@workspace/print")
      if (live) setShape(qrShape(text))
    }
    void load()
    return () => {
      live = false
    }
  }, [text])
  return shape
}

export function QrImage({ text, label }: { text: string; label: string }) {
  const qr = useQrShape(text)
  const total = qr?.total ?? 1
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${total} ${total}`}
      className="size-32 shrink-0 rounded-lg border"
    >
      <rect width={total} height={total} fill="#fff" />
      <path
        d={qr?.path ?? ""}
        fill="#000"
        className={cn(
          "transition-opacity duration-150 ease-out",
          qr ? "opacity-100" : "opacity-0"
        )}
      />
    </svg>
  )
}
