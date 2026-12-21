const EASE_OUT = "ease-[cubic-bezier(0.23,1,0.32,1)]"

export const STEP_IN = `animate-in fade-in slide-in-from-right-3 duration-300 ${EASE_OUT}`

export const RISE = `animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both ${EASE_OUT}`

export const FADE = `animate-in fade-in duration-300 fill-mode-both ${EASE_OUT}`

const DELAYS = [
  "animation-delay-0",
  "animation-delay-[45ms]",
  "animation-delay-[90ms]",
  "animation-delay-[135ms]",
  "animation-delay-[180ms]",
  "animation-delay-[225ms]",
  "animation-delay-[270ms]",
  "animation-delay-[315ms]",
]

export function riseDelay(index: number): string {
  return DELAYS[Math.min(index, DELAYS.length - 1)] ?? ""
}
