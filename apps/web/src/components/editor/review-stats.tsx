import { siteStats } from "@workspace/core"
import type { Site } from "@workspace/core"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

function statTiles(stats: ReturnType<typeof siteStats>) {
  return [
    {
      label: "Breakers",
      value: stats.breakers,
      sub: `${stats.breakersWithPoints} described`,
    },
    {
      label: "RCDs",
      value: stats.rcds,
      sub: `${stats.breakersWithRcd} breakers behind one`,
    },
    {
      label: "Things",
      value: stats.points,
      sub: "lights, sockets, appliances",
    },
    {
      label: "Ports",
      value: stats.portsInUse,
      sub: `of ${stats.ports} in use`,
    },
    {
      label: "Rooms",
      value: stats.rooms,
      sub: `on ${stats.floors} floor${stats.floors === 1 ? "" : "s"}`,
    },
  ]
}

export function StatTiles({ site }: { site: Site }) {
  const tiles = statTiles(siteStats(site))
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {tiles.map((t) => (
        <li key={t.label}>
          <Card size="sm" className="h-full">
            <CardHeader>
              <CardDescription>{t.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{t.value}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {t.sub}
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}
