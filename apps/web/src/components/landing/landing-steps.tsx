const STRIP = [
  { code: "A3", label: "Kitchen sockets" },
  { code: "A4", label: "Kitchen lights" },
  { code: "A5", label: "Oven, hob" },
]

function PanelSketch() {
  return (
    <div className="grid grid-cols-6 gap-1">
      {["A1", "A2", "A3", "A4", "A5", "A6"].map((code) => (
        <span
          key={code}
          className="grid h-10 place-items-center rounded-md border bg-card text-xs font-medium text-muted-foreground tabular-nums"
        >
          {code}
        </span>
      ))}
    </div>
  )
}

function MapSketch() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-3 text-sm">
      <span className="text-muted-foreground">A5 is off. What went dead?</span>
      <span className="flex flex-wrap gap-1.5">
        {["Oven", "Hob"].map((thing) => (
          <span
            key={thing}
            className="rounded-full border border-primary px-2.5 py-0.5 text-primary"
          >
            {thing}
          </span>
        ))}
        <span className="rounded-full border px-2.5 py-0.5 text-muted-foreground">
          + Add
        </span>
      </span>
    </div>
  )
}

function StripSketch() {
  return (
    <div className="grid grid-cols-3 divide-x rounded-md border bg-card font-mono text-[0.625rem] leading-tight">
      {STRIP.map((cell) => (
        <span key={cell.code} className="flex flex-col gap-0.5 p-1.5">
          <span className="font-semibold">{cell.code}</span>
          <span className="truncate text-muted-foreground">{cell.label}</span>
        </span>
      ))}
    </div>
  )
}

const STEPS = [
  {
    title: "Draw your panel",
    text: "Tap in your rows and switches. fio numbers them A1, A2, A3 for you.",
    sketch: PanelSketch,
  },
  {
    title: "Map it in one walk",
    text: "Switch one breaker off and tap what went dead. Or pick a lamp and flip breakers until it goes out.",
    sketch: MapSketch,
  },
  {
    title: "Stick the labels on",
    text: "Print a strip for every row and a QR code for the door. Anyone who scans it can look things up.",
    sketch: StripSketch,
  },
]

export function LandingSteps() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-20 border-t bg-muted/40"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 py-20 lg:px-8 lg:py-28">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2
            id="how-it-works-title"
            className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
          >
            One walk around the house. Then never guess again.
          </h2>
          <p className="text-lg text-muted-foreground">
            No spreadsheets, no typing codes. fio walks you through it one step
            at a time on your phone.
          </p>
        </div>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="flex flex-col gap-5 rounded-3xl border bg-background p-6"
            >
              <span className="text-sm font-medium text-primary tabular-nums">
                Step {i + 1}
              </span>
              <div className="flex min-h-24 flex-col justify-center">
                <step.sketch />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-lg font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
