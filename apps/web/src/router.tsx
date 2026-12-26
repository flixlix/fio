import { createRouter as createTanStackRouter } from "@tanstack/react-router"
import { fromHomePath, toHomePath } from "@workspace/core"
import { routeTree } from "./routeTree.gen"

const homeAddresses = {
  input: ({ url }: { url: URL }) => {
    url.pathname = fromHomePath(url.pathname)
    return url
  },
  output: ({ url }: { url: URL }) => {
    url.pathname = toHomePath(url.pathname)
    return url
  },
}

function createAppRouter() {
  return createTanStackRouter({
    routeTree,
    rewrite: homeAddresses,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  })
}

export type AppRouter = ReturnType<typeof createAppRouter>

export function getRouter(): AppRouter {
  return createAppRouter()
}

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter
  }
}
