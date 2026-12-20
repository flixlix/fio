export type Syntax = "css" | "json" | "swift"

export type CommentHit = { line: number; text: string }

const swiftToolsVersion = "// swift-tools-version:"

function depthChange(char: string, closing: string | null): number {
  if (closing === null) {
    return 0
  }
  if (char === "(") {
    return 1
  }
  return char === closing ? -1 : 0
}

class CommentScanner {
  public readonly hits: CommentHit[] = []
  private index = 0
  private readonly source: string
  private readonly syntax: Syntax

  public constructor(source: string, syntax: Syntax) {
    this.source = source
    this.syntax = syntax
  }

  public scanCode(closing: string | null): void {
    let depth = 0
    while (this.index < this.source.length) {
      const char = this.source.charAt(this.index)
      if (closing !== null && char === closing && depth === 0) {
        this.index += 1
        return
      }
      depth += depthChange(char, closing)
      this.step(char)
    }
  }

  private step(char: string): void {
    if (this.isQuote(char)) {
      this.skipString(char)
    } else if (this.syntax !== "css" && this.startsWith("//")) {
      this.record("\n", 0)
    } else if (this.startsWith("/*")) {
      this.record("*/", 2)
    } else {
      this.index += 1
    }
  }

  private isQuote(char: string): boolean {
    return char === '"' || (this.syntax === "css" && char === "'")
  }

  private startsWith(text: string): boolean {
    return this.source.startsWith(text, this.index)
  }

  private record(terminator: string, terminatorLength: number): void {
    const end = this.source.indexOf(terminator, this.index + 2)
    const stop = end === -1 ? this.source.length : end + terminatorLength
    this.hits.push({
      line: this.source.slice(0, this.index).split("\n").length,
      text: this.source.slice(this.index, stop),
    })
    this.index = stop
  }

  private skipString(quote: string): void {
    const multiline = this.syntax === "swift" && this.startsWith('"""')
    const end = multiline ? '"""' : quote
    this.index += end.length
    while (this.index < this.source.length && !this.startsWith(end)) {
      if (!multiline && this.source.charAt(this.index) === "\n") {
        return
      }
      this.skipStringChar()
    }
    this.index += end.length
  }

  private skipStringChar(): void {
    if (this.source.charAt(this.index) !== "\\") {
      this.index += 1
      return
    }
    if (this.syntax === "swift" && this.source.charAt(this.index + 1) === "(") {
      this.index += 2
      this.scanCode(")")
      return
    }
    this.index += 2
  }
}

export function findComments(source: string, syntax: Syntax): CommentHit[] {
  const scanner = new CommentScanner(source, syntax)
  scanner.scanCode(null)
  return scanner.hits.filter(
    (hit) => syntax !== "swift" || !hit.text.startsWith(swiftToolsVersion)
  )
}
