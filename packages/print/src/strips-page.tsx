import { Page, Text, View } from "@react-pdf/renderer"
import { useMemo } from "react"
import type { SiteIndex } from "@workspace/core"
import { fitText, lineHeight } from "./fit-text"
import type { FittedText } from "./fit-text"
import type { LabelFonts } from "./fonts"
import { PageFooter } from "./page-footer"
import { mmToPt, panelStrips, stripHeightMm, widthOf } from "./layout"
import type { Strip, StripCell } from "./layout"
import { Ruler } from "./ruler"
import { cellPadding, codeBoxHeight, styles } from "./styles"

const codeBox = { height: codeBoxHeight, largest: 11, smallest: 5 }
const labelBox = {
  height: mmToPt(stripHeightMm) - codeBoxHeight - cellPadding * 2,
  largest: 8,
  smallest: 5,
}

function Lines({
  text: { size, lines },
  weight,
}: {
  text: FittedText
  weight: typeof styles.code | typeof styles.label
}) {
  const style = useMemo(
    () => ({ ...weight, fontSize: size, height: size * lineHeight }),
    [weight, size]
  )
  return lines.map((line, i) => (
    <Text key={`${String(i)}-${line}`} wrap={false} style={style}>
      {line}
    </Text>
  ))
}

function CellView({
  cell,
  first,
  fonts,
}: {
  cell: StripCell
  first: boolean
  fonts: LabelFonts
}) {
  const width = mmToPt(cell.widthMm)
  const inner = width - cellPadding * 2
  const style = useMemo(
    () => ({ ...styles.cell, ...(first ? {} : styles.cellDivider), width }),
    [first, width]
  )
  const code = fitText(cell.code, { ...codeBox, width: inner }, fonts.code)
  const label = fitText(cell.label, { ...labelBox, width: inner }, fonts.label)
  return (
    <View style={style}>
      <View style={styles.codeBox}>
        <Lines text={code} weight={styles.code} />
      </View>
      <Lines text={label} weight={styles.label} />
    </View>
  )
}

function StripView({
  strip: { panelName, row, part, parts, cells },
  fonts,
}: {
  strip: Strip
  fonts: LabelFonts
}) {
  const width = mmToPt(widthOf(cells))
  const style = useMemo(() => ({ ...styles.strip, width }), [width])
  const suffix = parts > 1 ? `, part ${String(part)} of ${String(parts)}` : ""
  return (
    <View style={styles.stripBlock} wrap={false}>
      <Text style={styles.stripCaption}>
        {`${panelName}, row ${String(row)}${suffix}`}
      </Text>
      <View style={style}>
        {cells.map((cell, i) => (
          <CellView
            key={`${cell.code}-${String(i)}`}
            cell={cell}
            first={i === 0}
            fonts={fonts}
          />
        ))}
        <View style={styles.stripEdge} />
      </View>
    </View>
  )
}

export function StripsPage({
  index,
  fonts,
  printedOn,
}: {
  index: SiteIndex
  fonts: LabelFonts
  printedOn: string
}) {
  const strips = index.panels.flatMap((panel) => panelStrips(panel))
  if (strips.length === 0) return null
  return (
    <Page size="A4" orientation="landscape" style={styles.page}>
      <Text style={styles.title}>{index.name}</Text>
      <Text style={styles.lead}>
        Cut out each strip and stick it under its row.
      </Text>
      <Ruler />
      {strips.map((strip) => (
        <StripView
          key={`${strip.panelName}-${String(strip.row)}-${String(strip.part)}`}
          strip={strip}
          fonts={fonts}
        />
      ))}
      <PageFooter printedOn={printedOn} />
    </Page>
  )
}
