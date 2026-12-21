import { createFileRoute } from "@tanstack/react-router"

import { LandingFeatures } from "@/components/landing/landing-features"
import {
  LandingCta,
  LandingFooter,
  LandingNav,
} from "@/components/landing/landing-frame"
import { LandingHero } from "@/components/landing/landing-hero"
import { LandingSteps } from "@/components/landing/landing-steps"
import { LandingVariantB } from "@/components/prototype/landing-variant-b"
import { LandingVariantC } from "@/components/prototype/landing-variant-c"
import { PrototypeSwitcher } from "@/components/prototype/prototype-switcher"

const VARIANTS = [
  { key: "A", name: "Live demo hero" },
  { key: "B", name: "Try it yourself" },
  { key: "C", name: "Before and after" },
]

export const Route = createFileRoute("/prototype/landing")({
  validateSearch: (search: Record<string, unknown>): { variant?: string } =>
    typeof search["variant"] === "string" ? { variant: search["variant"] } : {},
  head: () => ({ meta: [{ title: "Landing prototype · fio" }] }),
  component: LandingPrototype,
})

function VariantA() {
  return (
    <div id="top" className="min-h-svh">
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

function LandingPrototype() {
  const { variant = "A" } = Route.useSearch()
  return (
    <>
      {variant === "A" && <VariantA />}
      {variant === "B" && <LandingVariantB />}
      {variant === "C" && <LandingVariantC />}
      <PrototypeSwitcher variants={VARIANTS} current={variant} />
    </>
  )
}
