import { ruleTester } from "./rule-tester.ts"

import { tailwindTokens } from "./tailwind-tokens.ts"

const tsx = (code: string) => ({ code, filename: "view.tsx" })

ruleTester.run("tailwind-tokens", tailwindTokens, {
  valid: [
    tsx(
      '<div className="flex size-4 gap-2 bg-background text-muted-foreground" />'
    ),
    tsx('<div className="w-4 h-6 bg-primary/40 text-background/70" />'),
    tsx('<div className="sm:w-4 h-4" />'),
    tsx('<div className="sticky top-0 z-20" />'),
    tsx('<DialogContent className="max-w-md" />'),
    tsx(
      '<div className="bg-chart-1 border-destructive ring-ring/30 [&_svg]:size-4" />'
    ),
    tsx('const meta = { content: "#ffffff" }'),
    tsx('const label = "dark: night mode"'),
  ],
  invalid: [
    {
      ...tsx('<div className="bg-muted dark:bg-card" />'),
      errors: [{ messageId: "darkVariant" }],
    },
    {
      ...tsx('<div className="hover:dark:text-foreground" />'),
      errors: [{ messageId: "darkVariant" }],
    },
    {
      ...tsx('<div className="space-y-4" />'),
      errors: [{ messageId: "spaceBetween" }],
    },
    {
      ...tsx('<div className="w-4 h-4" />'),
      errors: [{ messageId: "sizePair" }],
    },
    {
      ...tsx('<div className="md:h-[3rem] md:w-[3rem]" />'),
      errors: [{ messageId: "sizePair" }],
    },
    {
      ...tsx('<div className="bg-red-500" />'),
      errors: [{ messageId: "rawColor" }],
    },
    {
      ...tsx('<div className="text-white" />'),
      errors: [{ messageId: "rawColor" }],
    },
    {
      ...tsx('<div className="border-[#ff0000]" />'),
      errors: [{ messageId: "rawColor" }],
    },
    {
      ...tsx('<div className="bg-[oklch(0.5_0.2_30)]" />'),
      errors: [{ messageId: "rawColor" }],
    },
    {
      ...tsx('<DialogContent className="z-50" />'),
      errors: [{ messageId: "overlayZIndex" }],
    },
    {
      ...tsx('<div className={cn("flex", active && "dark:bg-card")} />'),
      errors: [{ messageId: "darkVariant" }],
    },
    {
      ...tsx('<div className={`gap-2 ${open ? "space-x-2" : ""}`} />'),
      errors: [{ messageId: "spaceBetween" }],
    },
    {
      ...tsx('const tone = cn("bg-blue-600", "text-white")'),
      errors: [{ messageId: "rawColor" }, { messageId: "rawColor" }],
    },
    {
      ...tsx(
        'const variants = cva("flex", { variants: { tone: { warn: "bg-amber-100" } } })'
      ),
      errors: [{ messageId: "rawColor" }],
    },
  ],
})
