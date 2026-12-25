import { StyleSheet } from "@react-pdf/renderer"
import { fontFamily, semiBoldWeight } from "./fonts"
import { mmToPt, stripHeightMm } from "./layout"

const hairline = 0.5
const pagePaddingMm = 12
const footerMm = 7
const ink = "#111111"
const quiet = "#555555"
const cutLine = "#777777"
const rule = "#cccccc"

export const cellPadding = 3
export const codeBoxHeight = 12.5

export const styles = StyleSheet.create({
  page: {
    padding: mmToPt(pagePaddingMm),
    paddingBottom: mmToPt(pagePaddingMm + footerMm),
    fontFamily,
    fontSize: 9,
    color: ink,
  },
  title: { fontSize: 18, fontWeight: semiBoldWeight, marginBottom: 4 },
  lead: { fontSize: 10, marginBottom: 4 },
  muted: { color: quiet },
  strong: { fontWeight: semiBoldWeight },
  footer: {
    position: "absolute",
    bottom: mmToPt(pagePaddingMm),
    left: mmToPt(pagePaddingMm),
    right: mmToPt(pagePaddingMm),
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: quiet,
  },
  ruler: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  stripBlock: { marginTop: 16 },
  stripCaption: { fontSize: 8, color: quiet, marginBottom: 4 },
  strip: { flexDirection: "row", height: mmToPt(stripHeightMm) },
  stripEdge: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: hairline,
    borderColor: cutLine,
  },
  cell: { height: "100%", flexShrink: 0, padding: cellPadding },
  cellDivider: { borderLeftWidth: hairline, borderColor: cutLine },
  codeBox: { height: codeBoxHeight },
  code: { fontWeight: semiBoldWeight, lineHeight: 1 },
  label: { lineHeight: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  headerText: { flex: 1 },
  heading: { fontSize: 12, fontWeight: semiBoldWeight },
  table: { marginTop: 16 },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: hairline,
    borderColor: rule,
    paddingVertical: 4,
  },
  tableHead: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: ink,
    paddingVertical: 4,
    fontSize: 8,
    color: quiet,
  },
  codeCell: { width: "10%", paddingRight: 6, fontWeight: semiBoldWeight },
  colCode: { width: "10%", paddingRight: 6 },
  colDetail: { width: "14%", paddingRight: 6 },
  colWhere: { width: "28%", paddingRight: 6 },
  colFeeds: { width: "48%" },
})
