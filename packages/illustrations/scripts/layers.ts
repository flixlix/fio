import type { IllustrationName } from "#illustration"

type Layer = { name: string; scene: IllustrationName; css: string }

const only = (selector: string, css = "") =>
  `.art * { visibility: hidden; } :is(${selector}), :is(${selector}) * { visibility: visible; } ${css}`
const without = (selector: string, css = "") =>
  `:is(${selector}) { display: none; } ${css}`

const switchedOn =
  ".art-dead, .art-beam { opacity: 1; } .art-bulb { fill: #fff; }"

export const layers: Layer[] = [
  {
    name: "find-base",
    scene: "find",
    css: without(".art-shut, .art-door"),
  },
  {
    name: "find-shut",
    scene: "find",
    css: only(".art-shut", ".art-shut { transform: none; }"),
  },
  { name: "find-door", scene: "find", css: only(".art-door") },
  { name: "draw-base", scene: "draw", css: without(".art-drop, .art-late") },
  { name: "draw-breaker", scene: "draw", css: only(".art-drop") },
  { name: "draw-label", scene: "draw", css: only(".art-late") },
  {
    name: "walk-dark",
    scene: "walk",
    css: without(".art-lever-off, .art-pop"),
  },
  {
    name: "walk-lit",
    scene: "walk",
    css: without(".art-lever-off, .art-pop", switchedOn),
  },
  {
    name: "walk-lever",
    scene: "walk",
    css: only(".art-lever-off", ".art-lever-off { transform: none; }"),
  },
  { name: "walk-label", scene: "walk", css: only(".art-pop") },
]
