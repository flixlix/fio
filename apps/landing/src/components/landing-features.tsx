export function LandingFeatures() {
  return (
    <section
      id="features"
      aria-label="More"
      className="mx-auto max-w-6xl scroll-mt-16 px-5 pb-24 lg:px-8 lg:pb-32"
    >
      <div className="landing-reveal flex flex-col gap-2 rounded-[1.75rem] bg-primary/12 p-8 sm:p-10">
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
