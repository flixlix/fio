import type { Site } from "@workspace/core"

export async function downloadLabels(
  site: Site,
  shareUrl: string | null
): Promise<void> {
  const { renderLabelsPdf } = await import("@workspace/print")
  const bytes = await renderLabelsPdf(site, { url: shareUrl })
  const url = URL.createObjectURL(
    new Blob([bytes], { type: "application/pdf" })
  )
  const link = document.createElement("a")
  link.href = url
  link.download = `${site.name} labels.pdf`
  link.click()
  URL.revokeObjectURL(url)
}
