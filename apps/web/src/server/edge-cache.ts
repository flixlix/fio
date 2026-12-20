const cacheName = "fio-shared"

export function isCacheableShare(request: Request): boolean {
  return (
    request.method === "GET" &&
    new URL(request.url).pathname.startsWith("/api/v1/shared/")
  )
}

export async function cachedResponse(
  request: Request,
  load: () => Promise<Response>,
  keepAlive: (work: Promise<unknown>) => void
): Promise<Response> {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request)
  if (hit) return hit
  const response = await load()
  if (response.ok) keepAlive(cache.put(request, response.clone()))
  return response
}
