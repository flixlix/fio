export type Measure = (text: string, size: number) => number

export type FittedText = { size: number; lines: string[] }

export type TextBox = {
  width: number
  height: number
  largest: number
  smallest: number
}

export const lineHeight = 1.15

const step = 0.5
const ellipsis = "…"

type Wrapped = { lines: string[]; broken: boolean }

function breakWord(word: string, fits: (text: string) => boolean): string[] {
  const parts: string[] = []
  let current = ""
  for (const char of word) {
    if (current !== "" && !fits(current + char)) {
      parts.push(current)
      current = ""
    }
    current += char
  }
  return [...parts, current]
}

function wrap(text: string, fits: (text: string) => boolean): Wrapped {
  const lines: string[] = []
  let current = ""
  let broken = false
  for (const word of text.split(/\s+/u).filter(Boolean)) {
    const joined = current === "" ? word : `${current} ${word}`
    if (fits(joined)) {
      current = joined
      continue
    }
    if (current !== "") lines.push(current)
    const parts = fits(word) ? [word] : breakWord(word, fits)
    broken ||= parts.length > 1
    current = parts.pop() ?? ""
    lines.push(...parts)
  }
  if (current !== "") lines.push(current)
  return { lines, broken }
}

function cut(line: string, fits: (text: string) => boolean): string {
  let kept = line
  while (kept !== "" && !fits(`${kept}${ellipsis}`)) kept = kept.slice(0, -1)
  return `${kept.trimEnd()}${ellipsis}`
}

export function fitText(
  text: string,
  box: TextBox,
  measure: Measure
): FittedText {
  let broken: FittedText | null = null
  for (let size = box.largest; size >= box.smallest; size -= step) {
    const wrapped = wrap(text, (part) => measure(part, size) <= box.width)
    const tall = wrapped.lines.length * size * lineHeight > box.height
    if (!tall && !wrapped.broken) return { size, lines: wrapped.lines }
    if (!tall) broken ??= { size, lines: wrapped.lines }
  }
  if (broken) return broken
  const size = box.smallest
  const fits = (part: string) => measure(part, size) <= box.width
  const room = Math.max(1, Math.floor(box.height / (size * lineHeight)))
  const lines = wrap(text, fits).lines.slice(0, room)
  return {
    size,
    lines: [...lines.slice(0, -1), cut(lines.at(-1) ?? "", fits)],
  }
}
