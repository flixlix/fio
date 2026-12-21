import { createFileRoute } from "@tanstack/react-router"

import { LandingFeatures } from "@/components/landing/landing-features"
import {
  LandingCta,
  LandingFooter,
  LandingNav,
} from "@/components/landing/landing-frame"
import { LandingHero } from "@/components/landing/landing-hero"
import { LandingSteps } from "@/components/landing/landing-steps"

const description =
  "Search your electrical panel and network cabinet by room or thing. fio says which switch to flip and where it sits."

export const Route = createFileRoute("/landing")({
  head: () => ({
    meta: [
      { title: "fio · Know which switch, before you reach the panel" },
      { name: "description", content: description },
      { property: "og:description", content: description },
    ],
  }),
  component: Landing,
})

function Landing() {
  return (
    <div id="top" className="min-h-svh scroll-smooth">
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
