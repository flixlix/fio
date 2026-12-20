const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

function urlOf(body: unknown): string {
  if (typeof body === "object" && body !== null && "url" in body) {
    const { url } = body
    if (typeof url === "string" && url !== "") return url
  }
  throw new Error("The share link has no url")
}

export async function createLabelsShareLink(
  siteId: string,
  now: Date = new Date()
): Promise<string> {
  const response = await globalThis.fetch(
    `/api/v1/sites/${encodeURIComponent(siteId)}/share-links`,
    {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: `Printed labels ${dateFormat.format(now)}`,
      }),
    }
  )
  if (!response.ok) throw new Error(`Share link failed: ${response.status}`)
  const body: unknown = await response.json()
  return urlOf(body)
}
