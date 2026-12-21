import { Illustration } from "@workspace/illustrations"

export function LandingFeatures() {
  return (
    <section
      id="features"
      aria-label="More"
      className="mx-auto grid max-w-6xl scroll-mt-16 gap-5 px-5 pb-24 lg:grid-cols-[2fr_1fr] lg:px-8 lg:pb-32"
    >
      <div className="landing-reveal flex min-h-80 flex-col justify-between gap-10 overflow-hidden rounded-[1.75rem] bg-foreground text-background">
        <p className="max-w-md px-8 pt-8 text-[1.75rem] leading-tight font-medium tracking-[-0.02em] sm:px-10 sm:pt-10">
          Network cabinet too.{" "}
          <span className="opacity-55">
            Every port, every wall jack, every camera.
          </span>
        </p>
        <Illustration name="cabinet" className="dark w-full" />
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
