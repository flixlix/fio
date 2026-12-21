import {
  RiBatteryFill,
  RiSearchLine,
  RiSignalCellular3Fill,
  RiWifiFill,
} from "@remixicon/react"
import { cn } from "@workspace/ui/lib/utils"

import { useDemoCycle } from "@/components/landing/use-demo-cycle"

const SLOTS = Array.from({ length: 10 }, (_, slot) => slot)

function StatusBar() {
  return (
    <div className="absolute inset-x-0 top-0 flex h-[62px] items-center justify-between px-[46px] pt-1.5 text-[17px] font-semibold">
      <span>9:41</span>
      <span className="flex items-center gap-1.5">
        <RiSignalCellular3Fill className="size-[18px]" />
        <RiWifiFill className="size-[18px]" />
        <RiBatteryFill className="size-[26px]" />
      </span>
    </div>
  )
}

const ROWS = ["Top row", "Bottom row"] as const
const CELL_PX = 32
const GAP_PX = 4

const OUTLINES = new Map(
  ROWS.flatMap((row, rowIndex) =>
    SLOTS.map((slot) => [
      `${row}:${slot}`,
      {
        translate: `calc(${slot} * (100% + ${GAP_PX}px)) ${rowIndex * (CELL_PX + GAP_PX)}px`,
      },
    ])
  )
)

function PanelRows({ row, slot }: { row: string; slot: number }) {
  return (
    <div className="relative flex flex-col gap-1">
      {ROWS.map((name) => (
        <div key={name} className="flex gap-1">
          {SLOTS.map((cell) => (
            <span key={cell} className="h-8 flex-1 rounded-md border" />
          ))}
        </div>
      ))}
      <span
        style={OUTLINES.get(`${row}:${slot}`)}
        className="absolute top-0 left-0 h-8 w-[calc((100%-36px)/10)] rounded-md shadow-[inset_0_0_0_2px_var(--color-primary)] transition-[translate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
      />
    </div>
  )
}

export function PhoneAnswer() {
  const { answer, typed, ready, shown } = useDemoCycle()
  return (
    <div className="relative flex h-full flex-col gap-4 px-5 pt-[70px] pb-10 text-left text-[17px]">
      <StatusBar />
      <p className="px-1 text-[34px] leading-tight font-bold tracking-tight">
        Home
      </p>
      <div className="flex h-11 items-center gap-2 rounded-xl bg-muted px-3">
        <RiSearchLine className="size-[18px] text-muted-foreground" />
        <span>
          {answer.query.slice(0, typed)}
          <span className="ml-px inline-block h-5 w-0.5 translate-y-1 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
        </span>
      </div>
      <div
        className={cn(
          "flex flex-col gap-4 transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
          ready ? "opacity-100" : "opacity-30"
        )}
      >
        <div className="flex flex-col gap-4 rounded-3xl border p-5">
          <span className="text-[15px] text-muted-foreground">Switch off</span>
          <span
            key={shown.code}
            className="grid h-[72px] min-w-[84px] animate-in place-items-center self-start rounded-[20px] border-2 border-primary px-4 text-[32px] font-semibold text-primary tabular-nums duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] zoom-in-90 fade-in"
          >
            {shown.code}
          </span>
          <span className="text-[20px] leading-snug font-medium">
            {shown.row},
            <br />
            {shown.position}
          </span>
          <PanelRows row={shown.row} slot={shown.slot} />
        </div>
        <p className="rounded-2xl bg-muted px-4 py-3.5 text-[15px] text-muted-foreground">
          Also on {shown.code}: {shown.alsoOn}
        </p>
      </div>
      <span className="mt-auto grid h-[54px] place-items-center rounded-2xl bg-foreground font-medium text-background">
        It’s off
      </span>
      <span className="absolute bottom-2 left-1/2 h-[5px] w-[140px] -translate-x-1/2 rounded-full bg-foreground" />
    </div>
  )
}
