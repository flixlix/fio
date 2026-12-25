import { Text, View } from "@react-pdf/renderer"
import { styles } from "./styles"

export function PageFooter({ printedOn }: { printedOn: string }) {
  return (
    <View fixed style={styles.footer}>
      <Text>{`Made with fio on ${printedOn}`}</Text>
      <Text
        render={({ pageNumber, totalPages }) =>
          `Page ${String(pageNumber)} of ${String(totalPages)}`
        }
      />
    </View>
  )
}
