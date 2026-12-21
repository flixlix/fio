import QRCode from "qrcode"

function qrPath(text: string): { size: number; path: string } {
  const { size, data } = QRCode.create(text, {
    errorCorrectionLevel: "M",
  }).modules
  const cells: string[] = []
  for (const [index, cell] of data.entries()) {
    if (cell === 1) {
      cells.push(`M${index % size} ${Math.floor(index / size)}h1v1h-1z`)
    }
  }
  return { size, path: cells.join("") }
}

export function QrMark({
  text,
  className = "",
}: {
  text: string
  className?: string
}) {
  const { size, path } = qrPath(text)
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <path d={path} fill="currentColor" />
    </svg>
  )
}
