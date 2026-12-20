import { Page, Text, View } from "@react-pdf/renderer"
import { roomIndex } from "@workspace/core"
import type { Module, Site } from "@workspace/core"
import { mmToPt } from "./layout"
import { QrCode } from "./qr-code"
import { styles } from "./styles"

const qrSizeMm = 40

function feeds(module: Module, rooms: ReturnType<typeof roomIndex>): string {
  return module.points
    .map((point) => {
      const room = point.roomId === null ? null : rooms.get(point.roomId)
      return room ? `${room.room.name}: ${point.name}` : point.name
    })
    .join(", ")
}

function CircuitTable({ site }: { site: Site }) {
  const rooms = roomIndex(site)
  const modules = site.panels.flatMap((panel) => panel.modules)
  return (
    <View style={styles.table}>
      <View style={styles.tableHead}>
        <Text style={styles.colCode}>Breaker</Text>
        <Text style={styles.colRating}>Rating</Text>
        <Text style={styles.colLabel}>Label</Text>
        <Text style={styles.colFeeds}>Feeds</Text>
      </View>
      {modules.map((module) => (
        <View key={module.id} style={styles.tableRow} wrap={false}>
          <Text style={styles.colCode}>{module.code}</Text>
          <Text style={styles.colRating}>{module.rating}</Text>
          <Text style={styles.colLabel}>{module.label}</Text>
          <Text style={styles.colFeeds}>{feeds(module, rooms)}</Text>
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
            Always check a circuit is dead with a voltage tester.
          </Text>
        </View>
        {url !== null && <QrCode text={url} sizePt={mmToPt(qrSizeMm)} />}
      </View>
      <CircuitTable site={site} />
      <PortTable site={site} />
    </Page>
  )
}
