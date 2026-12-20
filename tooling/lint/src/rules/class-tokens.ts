const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"

const colorUtility =
  "bg|text|border|border-[trblxy]|border-[se]|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|shadow|accent|caret|divide|placeholder|inset-shadow|inset-ring"

const paletteColor = new RegExp(
  `^-?(?:${colorUtility})-(?:(?:${palette})-\\d{2,3}|black|white)(?:/\\S+)?$`
)

const arbitraryColor = /\[(?:#|(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\()/

const sizeUtility = /^(w|h)-(\d+(?:\.\d+)?|px|\[[^\]]+\])$/

const overlayPart =
  /^(?:AlertDialog|Dialog|Drawer|Sheet|Popover|DropdownMenu|ContextMenu|Menubar|NavigationMenu|Select|Tooltip|HoverCard|Command|Combobox|Toast)\w*$/

export type ClassProblem =
  | "darkVariant"
  | "spaceBetween"
  | "sizePair"
  | "rawColor"
  | "overlayZIndex"

export const isOverlayComponent = (name: string) => overlayPart.test(name)

const utilityOf = (token: string) => {
  let depth = 0
  let last = -1
  for (let i = 0; i < token.length; i++) {
    const char = token[i]
    if (char === "[") depth++
    else if (char === "]") depth--
    else if (char === ":" && depth === 0) last = i
  }
  const utility = token.slice(last + 1)
  return utility.startsWith("!") ? utility.slice(1) : utility
}

const variantsOf = (token: string) => {
  const utility = utilityOf(token)
  return token.slice(0, token.length - utility.length)
}

export function findClassProblems(
  classes: string,
  options: { overlay?: boolean } = {}
): ClassProblem[] {
  const problems = new Set<ClassProblem>()
  const sizes = new Map<string, Set<string>>()
  for (const token of classes.split(/\s+/).filter(Boolean)) {
    const utility = utilityOf(token)
    const variants = variantsOf(token)
    if (/(?:^|:)dark:/.test(`:${variants}`)) problems.add("darkVariant")
    if (/^-?space-[xy]-/.test(utility)) problems.add("spaceBetween")
    if (paletteColor.test(utility) || arbitraryColor.test(utility))
      problems.add("rawColor")
    if (options.overlay && /^-?z-/.test(utility)) problems.add("overlayZIndex")
    const size = sizeUtility.exec(utility)
    if (size) {
      const key = `${variants}${size[2]}`
      const axes = sizes.get(key) ?? new Set<string>()
      axes.add(size[1] ?? "")
      sizes.set(key, axes)
    }
  }
  for (const axes of sizes.values()) {
    if (axes.size === 2) problems.add("sizePair")
  }
  return [...problems]
}
