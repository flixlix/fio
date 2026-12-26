import { Path, Svg, Text, View } from "@react-pdf/renderer"
import { mmToPt } from "./layout"
import { styles } from "./styles"

const rulerMm = 100
const tickEveryMm = 10
const tickMm = 2
const heightMm = 4
const lineMm = 0.2

function rulerPath(): string {
  const middle = heightMm / 2
  const ticks = Array.from(
    { length: rulerMm / tickEveryMm + 1 },
    (_, i) => i * tickEveryMm
  ).map((x) => {
    const half = x === 0 || x === rulerMm ? middle : tickMm / 2
    return `M${String(x)} ${String(middle - half)}V${String(middle + half)}`
  })
  return `M0 ${String(middle)}H${String(rulerMm)}${ticks.join("")}`
}

const path = rulerPath()

export function Ruler() {
  return (
    <View style={styles.ruler}>
      <Svg
        width={mmToPt(rulerMm + lineMm)}
        height={mmToPt(heightMm)}
        viewBox={`${String(-lineMm / 2)} 0 ${String(rulerMm + lineMm)} ${String(heightMm)}`}
      >
        <Path d={path} stroke="#111111" strokeWidth={lineMm} fill="none" />
      </Svg>
      <Text style={styles.muted}>
        This line is 100 mm long. If yours is shorter, print again at 100 %, not
        “fit to page”.
      </Text>
    </View>
  )
}
