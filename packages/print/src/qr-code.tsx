import { Rect, Svg } from "@react-pdf/renderer"
import { qrMatrix } from "./qr"

export function QrCode({ text, sizePt }: { text: string; sizePt: number }) {
  const { size, dark } = qrMatrix(text)
  const quiet = 2
  const total = size + quiet * 2
  return (
    <Svg
      width={sizePt}
      height={sizePt}
      viewBox={`0 0 ${String(total)} ${String(total)}`}
    >
      {dark.flatMap((isDark, index) =>
        isDark
          ? [
              <Rect
                key={`${String(index % size)}-${String(Math.floor(index / size))}`}
                x={(index % size) + quiet}
                y={Math.floor(index / size) + quiet}
                width={1}
                height={1}
                fill="#000000"
              />,
            ]
          : []
      )}
    </Svg>
  )
}
