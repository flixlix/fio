import { LandingFeatures } from "@/components/landing-features"
import {
  LandingCta,
  LandingFooter,
  LandingNav,
} from "@/components/landing-frame"
import { LandingHero } from "@/components/landing-hero"
import { LandingSteps } from "@/components/landing-steps"

export function Landing() {
  return (
    <div id="top" className="min-h-svh scroll-smooth bg-muted/40">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingSteps />
        <LandingFeatures />
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  )
}
