import QRCode from "qrcode"

export type QrMatrix = { size: number; dark: boolean[] }

export function qrMatrix(text: string): QrMatrix {
  const code = QRCode.create(text, { errorCorrectionLevel: "M" })
  const { size, data } = code.modules
  return { size, dark: Array.from(data, (cell) => cell === 1) }
}
