import { Illustration } from "@workspace/illustrations"
import type { IllustrationName, Play } from "@workspace/illustrations"
import { useEffect, useRef, useState } from "react"

const IN_VIEW = { threshold: 0.6 }

function usePlayInView() {
  const ref = useRef<HTMLLIElement>(null)
  const [play, setPlay] = useState<Play>("still")

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting === true) {
        setPlay("run")
        observer.disconnect()
      } else {
        setPlay("ready")
      }
    }, IN_VIEW)
    if (ref.current) observer.observe(ref.current)
    return () => {
      observer.disconnect()
    }
  }, [])

  return { ref, play }
}

function Step({
  title,
  text,
  art,
}: {
  title: string
  text: string
  art: IllustrationName
}) {
  const { ref, play } = usePlayInView()
  return (
    <li
      ref={ref}
      className="landing-reveal flex flex-col justify-between gap-7 overflow-hidden rounded-[1.75rem] bg-muted/60"
    >
      <p className="px-7 pt-7 text-lg sm:px-8 sm:pt-8">
        <span className="font-medium">{title}</span>{" "}
        <span className="text-muted-foreground">{text}</span>
      </p>
      <Illustration name={art} play={play} className="w-full" />
    </li>
  )
}

export function LandingSteps() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="steps-title"
      className="scroll-mt-16 border-t bg-background"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-24 lg:gap-14 lg:px-8 lg:py-32">
        <h2
          id="steps-title"
          className="max-w-xl text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-5xl"
        >
          Three steps.{" "}
          <span className="text-muted-foreground">You only do them once.</span>
        </h2>
        <ol className="landing-stagger grid gap-5 md:grid-cols-3">
          <Step
            title="Draw it."
            text="Rows and switches, by tapping."
            art="draw"
          />
          <Step
            title="Walk it."
            text="Flip one off, tap what went dark."
            art="walk"
          />
          <Step
            title="Stick it."
            text="Strips under rows, QR on the door."
            art="stick"
          />
        </ol>
      </div>
    </section>
  )
}
