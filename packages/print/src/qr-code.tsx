import { Path, Svg } from "@react-pdf/renderer"
import { qrShape } from "./qr"

export function QrCode({ text, sizePt }: { text: string; sizePt: number }) {
  const { total, path } = qrShape(text)
  return (
    <Svg
      width={sizePt}
      height={sizePt}
      viewBox={`0 0 ${String(total)} ${String(total)}`}
    >
      <Path d={path} fill="#000000" />
    </Svg>
  )
}
