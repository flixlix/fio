import { Font } from "@react-pdf/renderer"
import type { Measure } from "./fit-text"
import regular from "./fonts/Geist-Regular.ttf?inline"
import semiBold from "./fonts/Geist-SemiBold.ttf?inline"

export type LabelFonts = { code: Measure; label: Measure }

export const fontFamily = "Geist"
const regularWeight = 400
export const semiBoldWeight = 600

Font.register({
  family: fontFamily,
  fonts: [{ src: regular }, { src: semiBold, fontWeight: semiBoldWeight }],
})

Font.registerHyphenationCallback((word) => [word])

async function loadMeasure(fontWeight: number): Promise<Measure> {
  const descriptor = { fontFamily, fontWeight }
  await Font.load(descriptor)
  const font = Font.getFont(descriptor).data
  if (!font) throw new Error("The label font did not load")
  return (text, size) =>
    (font.layout(text).advanceWidth / font.unitsPerEm) * size
}

export async function loadLabelFonts(): Promise<LabelFonts> {
  const [code, label] = await Promise.all([
    loadMeasure(semiBoldWeight),
    loadMeasure(regularWeight),
  ])
  return { code, label }
}
