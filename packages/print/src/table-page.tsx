import { Page, Text, View } from "@react-pdf/renderer"
import type { SiteIndex } from "@workspace/core"
import { mmToPt } from "./layout"
import { PageFooter } from "./page-footer"
import { QrCode } from "./qr-code"
import { styles } from "./styles"
import { switchRows } from "./table-rows"
import type { TableRow } from "./table-rows"

const qrSizeMm = 40
const headingRoom = 60

function RowView({ row }: { row: TableRow }) {
  return (
    <View style={styles.tableRow} wrap={false}>
      <Text style={styles.codeCell}>{row.code}</Text>
      <Text style={styles.colDetail}>{row.detail}</Text>
      <View style={styles.colFeeds}>
        {row.title !== "" && <Text style={styles.strong}>{row.title}</Text>}
        {row.lines.map((line) => (
          <Text key={line}>{line}</Text>
        ))}
      </View>
    </View>
  )
}

function Table({ heading, rows }: { heading: string; rows: TableRow[] }) {
  if (rows.length === 0) return null
  return (
    <View style={styles.table}>
      <Text style={styles.heading} minPresenceAhead={headingRoom}>
        {heading}
      </Text>
      <View fixed style={styles.tableHead}>
        <Text style={styles.colCode}>Switch</Text>
        <Text style={styles.colDetail}>Rating</Text>
        <Text style={styles.colFeeds}>Feeds</Text>
      </View>
      {rows.map((row) => (
        <RowView key={row.key} row={row} />
      ))}
    </View>
  )
}

function Header({ name, url }: { name: string; url: string | null }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text style={styles.title}>{name}</Text>
        {url !== null && (
          <Text style={styles.lead}>
            Something went off? Scan the code to see which switch it is and what
            it feeds. No app needed.
          </Text>
        )}
        <Text style={styles.muted}>
          Check with a voltage tester before you touch any wires.
        </Text>
      </View>
      {url !== null && <QrCode text={url} sizePt={mmToPt(qrSizeMm)} />}
    </View>
  )
}

export function TablePage({
  index,
  table,
  url,
  printedOn,
}: {
  index: SiteIndex
  table: boolean
  url: string | null
  printedOn: string
}) {
  return (
    <Page size="A4" style={styles.page}>
      <Header name={index.name} url={url} />
      {table &&
        index.panels.map((panel) => (
          <Table
            key={panel.panel.id}
            heading={panel.panel.name}
            rows={switchRows(panel)}
          />
        ))}
      <PageFooter printedOn={printedOn} />
    </Page>
  )
}
