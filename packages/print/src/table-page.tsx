import { Page, Text, View } from "@react-pdf/renderer"
import { codesInWords, roomIndex } from "@workspace/core"
import type { Site, Switch } from "@workspace/core"
import { mmToPt } from "./layout"
import { QrCode } from "./qr-code"
import { styles } from "./styles"

const qrSizeMm = 40

function feeds(
  sw: Switch,
  rooms: ReturnType<typeof roomIndex>,
  switches: readonly Switch[]
): string {
  const things = sw.things.map((thing) => {
    const room = thing.roomId === null ? null : rooms.get(thing.roomId)
    return room ? `${room.room.name}: ${thing.name}` : thing.name
  })
  const fed = codesInWords(switches.filter((other) => other.rcdId === sw.id))
  return [...things, fed].filter(Boolean).join(", ")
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
          <Text style={styles.colFeeds}>{feeds(sw, rooms, switches)}</Text>
        </View>
      ))}
    </View>
  )
}

function PortTable({ site }: { site: Site }) {
  const rooms = roomIndex(site)
  const ports = site.cabinets.flatMap((cabinet) => cabinet.ports)
  if (ports.length === 0) return null
  return (
    <View style={styles.table}>
      <View style={styles.tableHead}>
        <Text style={styles.colCode}>Port</Text>
        <Text style={styles.colRating}>PoE</Text>
        <Text style={styles.colLabel}>Room and jack</Text>
        <Text style={styles.colFeeds}>Device</Text>
      </View>
      {ports.map((port) => (
        <View key={port.n} style={styles.tableRow} wrap={false}>
          <Text style={styles.colCode}>{String(port.n)}</Text>
          <Text style={styles.colRating}>{port.poe ? "PoE" : ""}</Text>
          <Text style={styles.colLabel}>
            {[
              port.roomId === null ? "" : rooms.get(port.roomId)?.room.name,
              port.jack,
            ]
              .filter(Boolean)
              .join(", ")}
          </Text>
          <Text style={styles.colFeeds}>{port.device}</Text>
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
      <PortTable site={site} />
    </Page>
  )
}
