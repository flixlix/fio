import { cn } from "@workspace/ui/lib/utils"

export type PrintParts = { labels: boolean; table: boolean; qr: boolean }

type CellWidth = "one" | "two"

const cellWidths: Record<CellWidth, string> = {
  one: "flex-1",
  two: "flex-2",
}

const strips: readonly (readonly CellWidth[])[] = [
  ["two", "one", "one", "one", "two", "one", "one"],
  ["one", "one", "two", "one", "one", "one", "two"],
  ["one", "two", "one", "one", "one", "one", "two"],
]

const feedWidths = [
  "w-4/5",
  "w-3/5",
  "w-full",
  "w-1/2",
  "w-3/4",
  "w-11/12",
  "w-4/5",
]

const qrPath =
  "M0 0h7v7h-7zM1 1v5h5v-5zM2 2h3v3h-3zM10 0h7v7h-7zM11 1v5h5v-5zM12 2h3v3h-3zM0 10h7v7h-7zM1 11v5h5v-5zM2 12h3v3h-3zM8 1h1v2h-1zM8 5h1v3h-1zM1 8h3v1h-3zM6 8h2v1h-2zM10 8h2v2h-2zM14 8h3v1h-3zM8 11h2v3h-2zM12 11h3v2h-3zM16 11h1v3h-1zM9 15h3v2h-3zM14 15h2v2h-2z"

const dark = "h-0.75 rounded-full bg-foreground/60"
const light = "h-0.5 rounded-full bg-foreground/25"

function Sheet({
  used,
  className,
  children,
}: {
  used: boolean
  className: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-sm border border-foreground/20",
        used ? "bg-card shadow-xs" : "border-dashed",
        className
      )}
    >
      {children}
    </div>
  )
}

function Part({
  on,
  className,
  children,
}: {
  on: boolean
  className: string
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "transition-opacity duration-150 motion-reduce:transition-none",
        !on && "opacity-0",
        className
      )}
    >
      {children}
    </div>
  )
}

function Strip({ cells }: { cells: readonly CellWidth[] }) {
  return (
    <div className="flex divide-x divide-foreground/30 border border-foreground/30">
      {cells.map((width, i) => (
        <div
          key={`${String(i)}-${width}`}
          className={cn("flex flex-col gap-0.75 p-0.75", cellWidths[width])}
        >
          <div className={cn(dark, "w-1.5")} />
          <div className={light} />
        </div>
      ))}
    </div>
  )
}

function TableRow({ feeds }: { feeds: string }) {
  return (
    <div className="flex items-center gap-1.5 border-b border-foreground/15 pb-0.75">
      <div className={cn(dark, "w-2")} />
      <div className={cn(light, "w-2.5")} />
      <div className="flex-1">
        <div className={cn(light, feeds)} />
      </div>
    </div>
  )
}

export function PrintPreview({ labels, table, qr }: PrintParts) {
  return (
    <div
      aria-hidden
      className="flex justify-center rounded-2xl bg-muted px-4 py-5"
    >
      <div className="flex w-64 items-center justify-between">
        <Sheet used={labels} className="aspect-[297/210] w-36 p-2.5">
          <Part on={labels} className="flex flex-1 flex-col gap-2">
            <div className={cn(dark, "w-10")} />
            {strips.map((cells) => (
              <Strip key={cells.join("-")} cells={cells} />
            ))}
          </Part>
        </Sheet>
        <Sheet used={table || qr} className="aspect-[210/297] w-26 gap-2 p-2.5">
          <div className="flex justify-between">
            <Part on={table || qr} className="flex flex-col gap-1.5">
              <div className={cn(dark, "w-8")} />
              <div className={cn(light, "w-10")} />
              <div className={cn(light, "w-7")} />
            </Part>
            <Part on={qr} className="size-7">
              <svg
                viewBox="0 0 17 17"
                fillRule="evenodd"
                className="fill-foreground/70"
              >
                <path d={qrPath} />
              </svg>
            </Part>
          </div>
          <Part on={table} className="flex flex-col gap-1.5">
            {feedWidths.map((feeds, i) => (
              <TableRow key={`${String(i)}-${feeds}`} feeds={feeds} />
            ))}
          </Part>
        </Sheet>
      </div>
    </div>
  )
}
