import { cn } from "@workspace/ui/lib/utils"

const PORTS = ["1", "2", "3", "4", "5", "6", "7", "8"]
const LIT = "3"
const SPARE = new Set(["6", "8"])

export function LandingFeatures() {
  return (
    <section
      id="features"
      aria-label="More"
      className="mx-auto grid max-w-6xl scroll-mt-16 gap-5 px-5 pb-24 lg:grid-cols-[2fr_1fr] lg:px-8 lg:pb-32"
    >
      <div className="landing-reveal flex min-h-80 flex-col justify-between gap-10 rounded-[1.75rem] bg-foreground p-8 text-background sm:p-10">
        <p className="max-w-md text-[1.75rem] leading-tight font-medium tracking-[-0.02em]">
          Network cabinet too.{" "}
          <span className="opacity-55">
            Every port, every wall jack, every camera.
          </span>
        </p>
        <div aria-hidden className="grid grid-cols-8 gap-1.5 select-none">
          {PORTS.map((port) => (
            <span
              key={port}
              className={cn(
                "h-11 rounded-lg border border-background/20",
                SPARE.has(port) && "border-dashed",
                port === LIT &&
                  "landing-glow border-primary shadow-[0_0_20px_color-mix(in_oklch,var(--color-primary)_45%,transparent)]"
              )}
            />
          ))}
        </div>
      </div>
      <div className="landing-reveal flex min-h-80 flex-col justify-between gap-10 rounded-[1.75rem] bg-primary/12 p-8 sm:p-10">
        <p className="text-[1.75rem] leading-tight font-medium tracking-[-0.02em]">
          Works before you sign up.
        </p>
        <p className="text-[0.9375rem] text-foreground/75">
          Saved on this phone. Sign in later to sync.
        </p>
      </div>
    </section>
  )
}
