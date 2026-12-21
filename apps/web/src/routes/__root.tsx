import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router"

import appCss from "@workspace/ui/globals.css?url"
import viewerCss from "@/styles/viewer.css?url"
import { PageViews } from "@/components/page-views"
import { SyncOnReconnect } from "@/components/sync-on-reconnect"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      {
        title: "fio",
      },
      {
        name: "description",
        content: "Your electrical panel and network cabinet, mapped.",
      },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: light)",
        content: "#ffffff",
      },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: dark)",
        content: "#0a0a0a",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "fio" },
      { property: "og:title", content: "fio" },
      {
        property: "og:description",
        content: "Your electrical panel and network cabinet, mapped.",
      },
      { property: "og:image", content: "/og.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content: "fio: know what every breaker feeds.",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "fio" },
      {
        name: "twitter:description",
        content: "Your electrical panel and network cabinet, mapped.",
      },
      { name: "twitter:image", content: "/og.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "stylesheet",
        href: viewerCss,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
  }),
  notFoundComponent: () => (
    <main className="container mx-auto p-4 pt-16">
      <h1>404</h1>
      <p>The requested page could not be found.</p>
    </main>
  ),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <SyncOnReconnect />
        <PageViews />
        <Scripts />
      </body>
    </html>
  )
}
