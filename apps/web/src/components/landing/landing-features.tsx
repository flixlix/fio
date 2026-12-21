import {
  RiCloudLine,
  RiGitBranchLine,
  RiLinksLine,
  RiQuestionAnswerLine,
} from "@remixicon/react"

const FEATURES = [
  {
    icon: RiQuestionAnswerLine,
    title: "Answers, not tables",
    text: "Ask for “hallway light” and get one switch, with where it sits said in words. No legend to decode.",
  },
  {
    icon: RiGitBranchLine,
    title: "The network cabinet too",
    text: "Every port, the wall jack it leads to and what’s plugged in, from the access point to the doorbell camera.",
  },
  {
    icon: RiLinksLine,
    title: "Share links for whoever’s fixing it",
    text: "A read-only link for the electrician, a tenant or the sticker on the door. Revoke it when the job is done.",
  },
  {
    icon: RiCloudLine,
    title: "Yours, on every device",
    text: "Start without an account. Sign in to sync across devices and invite whoever you share the home with.",
  },
]

const MOMENTS = [
  {
    title: "Changing a light fitting",
    text: "Cut the one breaker, keep the Wi-Fi and the fridge on.",
  },
  {
    title: "The power just tripped",
    text: "See what that switch feeds before you flip it back.",
  },
  {
    title: "The electrician is on the clock",
    text: "Send a link instead of paying them to trace it again.",
  },
  {
    title: "Handing over the keys",
    text: "Leave the next people a panel that explains itself.",
  },
]

export function LandingFeatures() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-20 border-t"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-20 lg:px-8 lg:py-28">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2
            id="features-title"
            className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
          >
            The panel door list, finally useful.
          </h2>
          <p className="text-lg text-muted-foreground">
            Everything you need when the lights are off and you’re standing in
            the hallway with a phone.
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <li
              key={feature.title}
              className="flex flex-col gap-4 rounded-3xl border p-6"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <feature.icon aria-hidden className="size-5" />
              </span>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-lg font-semibold tracking-tight">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground">{feature.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-6 pt-8">
          <h2 className="text-2xl font-semibold tracking-tight">
            You’ll be glad you did it when…
          </h2>
          <ul className="grid gap-x-8 gap-y-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {MOMENTS.map((moment) => (
              <li key={moment.title} className="flex flex-col gap-1">
                <h3 className="font-medium">{moment.title}</h3>
                <p className="text-sm text-muted-foreground">{moment.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
