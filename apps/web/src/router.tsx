import { createRouter as createTanStackRouter } from "@tanstack/react-router"
import { routeTree } from "./routeTree.gen"

function createAppRouter() {
  return createTanStackRouter({
    routeTree,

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
