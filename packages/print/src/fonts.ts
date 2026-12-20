import { Font } from "@react-pdf/renderer"
import regular from "./fonts/Geist-Regular.ttf?inline"
import semiBold from "./fonts/Geist-SemiBold.ttf?inline"

export const fontFamily = "Geist"

const semiBoldWeight = 600

Font.register({
  family: fontFamily,
  fonts: [{ src: regular }, { src: semiBold, fontWeight: semiBoldWeight }],
})

Font.registerHyphenationCallback((word) => [word])
