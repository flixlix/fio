import { cn } from "@workspace/ui/lib/utils"

type CellWidth = "one" | "two"

const cellWidths: Record<CellWidth, string> = {
  one: "flex-1",
  two: "flex-2",
}

const strips: readonly (readonly CellWidth[])[] = [
  ["two", "one", "one", "one", "two"],
  ["one", "one", "two", "one", "two"],
  ["one", "two", "one", "one", "two"],
]

const feedWidths = ["w-4/5", "w-3/5", "w-full", "w-1/2", "w-3/4", "w-11/12"]

const qrPath =
  "M0 0h7v7h-7zM1 1v5h5v-5zM2 2h3v3h-3zM10 0h7v7h-7zM11 1v5h5v-5zM12 2h3v3h-3zM0 10h7v7h-7zM1 11v5h5v-5zM2 12h3v3h-3zM8 1h1v2h-1zM8 5h1v3h-1zM1 8h3v1h-3zM6 8h2v1h-2zM10 8h2v2h-2zM14 8h3v1h-3zM8 11h2v3h-2zM12 11h3v2h-3zM16 11h1v3h-1zM9 15h3v2h-3zM14 15h2v2h-2z"

const dark = "h-0.75 rounded-full bg-foreground/60"
const light = "h-0.5 rounded-full bg-foreground/25"

function Sheet({
  className,
  children,
}: {
  className: string
  children: React.ReactNode
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex flex-col gap-2 rounded-sm border border-foreground/20 bg-card p-2 shadow-xs",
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
          className={cn(
            "flex flex-col gap-0.75 p-0.75 @md:gap-1 @md:p-1",
            cellWidths[width]
          )}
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
    <div className="flex items-center gap-1 border-b border-foreground/15 pb-0.75">
      <div className={cn(dark, "w-2")} />
      <div className={cn(light, "w-2.5")} />
      <div className="flex-1">
        <div className={cn(light, feeds)} />
      </div>
    </div>
  )
}

export function LabelsDrawing() {
  return (
    <Sheet className="aspect-[297/210] w-28 justify-between @md:w-40">
      <div className={cn(dark, "w-8")} />
      {strips.map((cells) => (
        <Strip key={cells.join("-")} cells={cells} />
      ))}
    </Sheet>
  )
}

function TableSheet({ qr }: { qr: boolean }) {
  return (
    <Sheet className="aspect-[210/297] w-20">
      <div className="flex justify-between">
        <div className="flex flex-col gap-1">
          <div className={cn(dark, "w-6")} />
          <div className={cn(light, "w-8")} />
          <div className={cn(light, "w-5")} />
        </div>
        <svg
          viewBox="0 0 17 17"
          fillRule="evenodd"
          className={cn("size-6 fill-foreground/70", !qr && "opacity-0")}
        >
          <path d={qrPath} />
        </svg>
      </div>
      <div className="flex flex-col gap-1">
        {feedWidths.map((feeds) => (
          <TableRow key={feeds} feeds={feeds} />
        ))}
      </div>
    </Sheet>
  )
}

export function TableDrawing() {
  return <TableSheet qr={false} />
}

export function TableWithCodeDrawing() {
  return <TableSheet qr />
}
