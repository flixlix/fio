import { describe, expect, it } from "vite-plus/test"

import { findComments } from "./comments.ts"

describe(findComments, () => {
  it("finds CSS block comments but not strings or selectors", () => {
    const css =
      '@import "a/*b*/c.css";\n* { color: red; }\n/* note */\na { b: url("//x") }'
    expect(findComments(css, "css")).toStrictEqual([
      { line: 3, text: "/* note */" },
    ])
  })

  it("finds JSON comments but not URLs in strings", () => {
    const json =
      '{\n  "url": "https://x//y", // trailing\n  /* block */ "a": 1\n}'
    expect(findComments(json, "json").map((hit) => hit.line)).toStrictEqual([
      2, 3,
    ])
  })

  it("finds Swift comments and skips strings with interpolation", () => {
    const swift = [
      "// swift-tools-version: 6.0",
      String.raw`let url = URL(string: "fio://site/\(id)//x")!`,
      String.raw`let text = "\(name.isEmpty ? "//" : name)"`,
      '"""',
      "// inside a multiline string",
      '"""',
      "/// Doc comment",
      "let a = 1 // trailing",
    ].join("\n")
    expect(findComments(swift, "swift").map((hit) => hit.line)).toStrictEqual([
      7, 8,
    ])
  })
})
