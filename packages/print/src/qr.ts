import QRCode from "qrcode"

const quietModules = 4

type QrMatrix = { size: number; dark: boolean[] }

export function qrMatrix(text: string): QrMatrix {
  const code = QRCode.create(text, { errorCorrectionLevel: "M" })
  const { size, data } = code.modules
  return { size, dark: Array.from(data, (cell) => cell === 1) }
}

export function qrShape(text: string): { total: number; path: string } {
  const { size, dark } = qrMatrix(text)
  const path = dark.flatMap((isDark, index) => {
    if (!isDark) return []
    const x = (index % size) + quietModules
    const y = Math.floor(index / size) + quietModules
    return [`M${String(x)} ${String(y)}h1v1h-1z`]
  })
  return { total: size + quietModules * 2, path: path.join("") }
}
