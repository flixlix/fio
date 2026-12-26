import { Page, Text, View } from "@react-pdf/renderer"
import { roomIndex } from "@workspace/core"
import type { Site, Switch } from "@workspace/core"
import { mmToPt } from "./layout"
import { QrCode } from "./qr-code"
import { styles } from "./styles"

const qrSizeMm = 40

function feeds(sw: Switch, rooms: ReturnType<typeof roomIndex>): string {
  return sw.things
    .map((thing) => {
      const room = thing.roomId === null ? null : rooms.get(thing.roomId)
      return room ? `${room.room.name}: ${thing.name}` : thing.name
    })
    .join(", ")
}

function BreakerTable({ site }: { site: Site }) {
  const rooms = roomIndex(site)
  const switches = site.panels.flatMap((panel) => panel.switches)
  return (
    <View style={styles.table}>
      <View style={styles.tableHead}>
        <Text style={styles.colCode}>Breaker</Text>
        <Text style={styles.colRating}>Rating</Text>
        <Text style={styles.colLabel}>Label</Text>
        <Text style={styles.colFeeds}>Feeds</Text>
      </View>
      {switches.map((sw) => (
        <View key={sw.id} style={styles.tableRow} wrap={false}>
          <Text style={styles.colCode}>{sw.code}</Text>
          <Text style={styles.colRating}>{sw.rating}</Text>
          <Text style={styles.colLabel}>{sw.label}</Text>
          <Text style={styles.colFeeds}>{feeds(sw, rooms)}</Text>
        </View>
      ))}
    </View>
  )
}

export function TablePage({ site, url }: { site: Site; url: string | null }) {
  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{site.name}</Text>
          <Text style={styles.muted}>
            Always check the wires are dead with a voltage tester.
          </Text>
        </View>
        {url !== null && <QrCode text={url} sizePt={mmToPt(qrSizeMm)} />}
      </View>
      <BreakerTable site={site} />
    </Page>
  )
}
