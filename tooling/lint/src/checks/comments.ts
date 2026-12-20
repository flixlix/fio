export type Syntax = "css" | "json" | "swift"

export type CommentHit = { line: number; text: string }

const allowedSwift = [/^\/\/ swift-tools-version:/]

export function findComments(source: string, syntax: Syntax): CommentHit[] {
  const hits: CommentHit[] = []
  const lineAt = (index: number) => source.slice(0, index).split("\n").length
  const lineComments = syntax !== "css"
  const quotes = syntax === "css" ? ["'", '"'] : ['"']
  let i = 0

  const skipString = (quote: string) => {
    const multiline = syntax === "swift" && source.startsWith('"""', i)
    const end = multiline ? '"""' : quote
    i += end.length
    while (i < source.length && !source.startsWith(end, i)) {
      if (source[i] === "\\") {
        if (syntax === "swift" && source[i + 1] === "(") {
          i += 2
          skipCode(")")
          continue
        }
        i += 2
        continue
      }
      if (!multiline && source[i] === "\n") return
      i++
    }
    i += end.length
  }

  const skipCode = (closing: string | null) => {
    let depth = 0
    while (i < source.length) {
      const char = source[i] ?? ""
      if (closing && char === "(") depth++
      if (closing && char === closing) {
        if (depth === 0) {
          i++
          return
        }
        depth--
      }
      if (quotes.includes(char)) {
        skipString(char)
        continue
      }
      if (lineComments && source.startsWith("//", i)) {
        const end = source.indexOf("\n", i)
        const stop = end === -1 ? source.length : end
        hits.push({ line: lineAt(i), text: source.slice(i, stop) })
        i = stop
        continue
      }
      if (source.startsWith("/*", i)) {
        const end = source.indexOf("*/", i + 2)
        const stop = end === -1 ? source.length : end + 2
        hits.push({ line: lineAt(i), text: source.slice(i, stop) })
        i = stop
        continue
      }
      i++
    }
  }

  skipCode(null)
  return hits.filter(
    (hit) =>
      syntax !== "swift" ||
      !allowedSwift.some((pattern) => pattern.test(hit.text))
  )
}
