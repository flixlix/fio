import { Page, Text, View } from "@react-pdf/renderer"
import { useMemo } from "react"
import type { Site } from "@workspace/core"
import { mmToPt, panelStrips } from "./layout"
import type { Strip, StripCell } from "./layout"
import { styles } from "./styles"

function CellView({ cell }: { cell: StripCell }) {
  const style = useMemo(
    () => ({ ...styles.cell, width: mmToPt(cell.widthMm) }),
    [cell.widthMm]
  )
  return (
    <View style={style}>
      <Text style={styles.code}>{cell.code}</Text>
      <Text style={styles.label}>{cell.label}</Text>
    </View>
  )
}

function StripView({ strip }: { strip: Strip }) {
  const caption = `${strip.panelName} · row ${String(strip.row)}${strip.part > 1 ? ` (part ${String(strip.part)})` : ""}`
  return (
    <View style={styles.stripBlock} wrap={false}>
      <Text style={styles.stripCaption}>{caption}</Text>
      <View style={styles.strip}>
        {strip.cells.map((cell, index) => (
          <CellView key={`${cell.code}-${String(index)}`} cell={cell} />
        ))}
      </View>
    </View>
  )
}

export function StripsPage({ site }: { site: Site }) {
  const strips = site.panels.flatMap((panel) => panelStrips(panel))
  return (
    <Page size="A4" orientation="landscape" style={styles.page}>
      <Text style={styles.title}>{site.name}: breaker labels</Text>
      <Text style={styles.muted}>
        Print at 100 % (no scaling). Cut along the dashed lines; each box is one
        DIN module wide (17.5 mm).
      </Text>
      {strips.map((strip) => (
        <StripView
          key={`${strip.panelName}-${String(strip.row)}-${String(strip.part)}`}
          strip={strip}
        />
      ))}
    </Page>
  )
}
