const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"

const colorUtility =
  "bg|text|border|border-[trblxy]|border-[se]|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|shadow|accent|caret|divide|placeholder|inset-shadow|inset-ring"

const paletteColor = new RegExp(
  `^-?(?:${colorUtility})-(?:(?:${palette})-\\d{2,3}|black|white)(?:/\\S+)?$`,
  "u"
)

const arbitraryColor = /\[(?:#|(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\()/u

const sizeUtility = /^(?<axis>w|h)-(?<value>\d+(?:\.\d+)?|px|\[[^\]]+\])$/u

const overlayPart =
  /^(?:AlertDialog|Dialog|Drawer|Sheet|Popover|DropdownMenu|ContextMenu|Menubar|NavigationMenu|Select|Tooltip|HoverCard|Command|Combobox|Toast)\w*$/u

export type ClassProblem =
  | "darkVariant"
  | "overlayZIndex"
  | "rawColor"
  | "sizePair"
  | "spaceBetween"

type Token = { utility: string; variants: string }

export function isOverlayComponent(name: string): boolean {
  return overlayPart.test(name)
}

function splitToken(token: string): Token {
  let depth = 0
  let last = -1
  for (let index = 0; index < token.length; index += 1) {
    const char = token.charAt(index)
    if (char === "[") {
      depth += 1
    } else if (char === "]") {
      depth -= 1
    } else if (char === ":" && depth === 0) {
      last = index
    }
  }
  const utility = token.slice(last + 1)
  return {
    utility: utility.startsWith("!") ? utility.slice(1) : utility,
    variants: token.slice(0, last + 1),
  }
}

function tokenProblems(token: Token, overlay: boolean): ClassProblem[] {
  const checks: [boolean, ClassProblem][] = [
    [`:${token.variants}`.includes(":dark:"), "darkVariant"],
    [/^-?space-[xy]-/u.test(token.utility), "spaceBetween"],
    [
      paletteColor.test(token.utility) || arbitraryColor.test(token.utility),
      "rawColor",
    ],
    [overlay && /^-?z-/u.test(token.utility), "overlayZIndex"],
  ]
  return checks.filter(([failed]) => failed).map(([, problem]) => problem)
}

function hasSizePair(tokens: readonly Token[]): boolean {
  const axesByValue = new Map<string, Set<string>>()
  for (const token of tokens) {
    const groups = sizeUtility.exec(token.utility)?.groups
    const axis = groups?.["axis"]
    const value = groups?.["value"]
    if (typeof axis === "string" && typeof value === "string") {
      const key = `${token.variants}${value}`
      const axes = axesByValue.get(key) ?? new Set<string>()
      axes.add(axis)
      axesByValue.set(key, axes)
    }
  }
  return [...axesByValue.values()].some((axes) => axes.size === 2)
}

export function findClassProblems(
  classes: string,
  options: { overlay?: boolean } = {}
): ClassProblem[] {
  const tokens = classes
    .split(/\s+/u)
    .filter((token) => token !== "")
    .map((token) => splitToken(token))
  const problems = new Set(
    tokens.flatMap((token) => tokenProblems(token, options.overlay === true))
  )
  if (hasSizePair(tokens)) {
    problems.add("sizePair")
  }
  return [...problems]
}
