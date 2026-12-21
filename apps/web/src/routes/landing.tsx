import { createFileRoute } from "@tanstack/react-router"

import { LandingFeatures } from "@/components/landing/landing-features"
import {
  LandingCta,
  LandingFooter,
  LandingNav,
} from "@/components/landing/landing-frame"
import { LandingHero } from "@/components/landing/landing-hero"
import { LandingSteps } from "@/components/landing/landing-steps"
import landingCss from "@/styles/landing.css?url"

const description =
  "Search your electrical panel and network cabinet by room or thing. fio says which switch to flip and where it sits."

export const Route = createFileRoute("/landing")({
  head: () => ({
    meta: [
      { title: "fio · Your panel, searchable" },
      { name: "description", content: description },
      { property: "og:description", content: description },
    ],
    links: [{ rel: "stylesheet", href: landingCss }],
  }),
  component: Landing,
})

function Landing() {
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
