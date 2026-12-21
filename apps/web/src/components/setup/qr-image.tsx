import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

type Cell = { key: string; x: number; y: number }

const quiet = 2

function useQrCells(text: string) {
  const [qr, setQr] = React.useState<{ total: number; cells: Cell[] } | null>(
    null
  )
  React.useEffect(() => {
    let live = true
    const load = async () => {
      const { qrMatrix } = await import("@workspace/print")
      const { size, dark } = qrMatrix(text)
      const cells = dark.flatMap((on, i) => {
        const x = (i % size) + quiet
        const y = Math.floor(i / size) + quiet
        return on ? [{ key: `${x}-${y}`, x, y }] : []
      })
      if (live) setQr({ total: size + quiet * 2, cells })
    }
    void load()
    return () => {
      live = false
    }
  }, [text])
  return qr
}

export function QrImage({ text, label }: { text: string; label: string }) {
  const qr = useQrCells(text)
  const total = qr?.total ?? 1
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${total} ${total}`}
      className="size-32 shrink-0 rounded-lg border"
    >
      <rect width={total} height={total} fill="#fff" />
      <g
        className={cn(
          "transition-opacity duration-150 ease-out",
          qr ? "opacity-100" : "opacity-0"
        )}
      >
        {qr?.cells.map((c) => (
          <rect key={c.key} x={c.x} y={c.y} width={1} height={1} fill="#000" />
        ))}
      </g>
    </svg>
  )
}
