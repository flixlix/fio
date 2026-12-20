import { StyleSheet } from "@react-pdf/renderer"
import { fontFamily } from "./fonts"
import { mmToPt, stripHeightMm } from "./layout"

const hairline = 0.5
const pagePaddingMm = 12

export const styles = StyleSheet.create({
  page: {
    padding: mmToPt(pagePaddingMm),
    fontFamily,
    fontSize: 9,
    color: "#111111",
  },
  title: { fontSize: 14, fontWeight: 600, marginBottom: 4 },
  muted: { color: "#666666" },
  stripBlock: { marginTop: 14 },
  stripCaption: { fontSize: 8, color: "#666666", marginBottom: 3 },
  strip: {
    flexDirection: "row",
    borderTopWidth: hairline,
    borderBottomWidth: hairline,
    borderLeftWidth: hairline,
    borderColor: "#999999",
    borderStyle: "dashed",
    alignSelf: "flex-start",
  },
  cell: {
    height: mmToPt(stripHeightMm),
    borderRightWidth: hairline,
    borderColor: "#999999",
    borderStyle: "dashed",
    paddingHorizontal: 2,
    paddingVertical: 3,
    justifyContent: "space-between",
  },
  code: { fontSize: 9, fontWeight: 600 },
  label: { fontSize: 6, lineHeight: 1.1 },
  header: { flexDirection: "row", justifyContent: "space-between" },
  table: { marginTop: 12 },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: hairline,
    borderColor: "#dddddd",
    paddingVertical: 3,
  },
  tableHead: {
    flexDirection: "row",
    borderBottomWidth: hairline,
    borderColor: "#dddddd",
    paddingVertical: 3,
    fontWeight: 600,
  },
  colCode: { width: "12%" },
  colRating: { width: "12%" },
  colLabel: { width: "30%" },
  colFeeds: { width: "46%" },
})
