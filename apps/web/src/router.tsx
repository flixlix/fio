import { createRouter as createTanStackRouter } from "@tanstack/react-router"
import { LANDING_PATH, isLandingHost } from "./lib/hosts"
import { routeTree } from "./routeTree.gen"

const landingRewrite = {
  input: ({ url }: { url: URL }) => {
    if (isLandingHost(url.host) && url.pathname === "/") {
      url.pathname = LANDING_PATH
    }
    return url
  },
  output: ({ url }: { url: URL }) => {
    if (isLandingHost(url.host) && url.pathname === LANDING_PATH) {
      url.pathname = "/"
    }
    return url
  },
}

function createAppRouter() {
  return createTanStackRouter({
    routeTree,
    rewrite: landingRewrite,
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
