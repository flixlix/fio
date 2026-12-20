import { ruleTester } from "./rule-tester.ts"

import { cognitiveComplexityRule } from "./cognitive-complexity.ts"

const limit = (max: number) => [{ max }]

ruleTester.run("cognitive-complexity", cognitiveComplexityRule, {
  invalid: [
    {
      code: "function f(a, b) { if (a) { if (b) { return 1 } } return 0 }",
      errors: [{ data: { max: "2", score: "3" }, messageId: "tooComplex" }],
      options: limit(2),
    },
    {
      code: "function f(a, b, c) { return a && b && c || a ? 1 : 2 }",
      errors: [{ data: { max: "2", score: "3" }, messageId: "tooComplex" }],
      options: limit(2),
    },
    {
      code: [
        "function sum(rows) {",
        "  let total = 0",
        "  outer: for (const row of rows) {",
        "    for (const cell of row) {",
        "      if (cell < 0) continue outer",
        "      total += cell",
        "    }",
        "  }",
        "  return total",
        "}",
      ].join("\n"),
      errors: [{ data: { max: "6", score: "7" }, messageId: "tooComplex" }],
      options: limit(6),
    },
    {
      code: "const f = (x) => { try { g() } catch { if (x) { h() } else if (x > 1) { i() } else { j() } } }",
      errors: [{ data: { max: "4", score: "5" }, messageId: "tooComplex" }],
      options: limit(4),
    },
    {
      code: "function outer(items) { return items.map((item) => item ? 1 : 0) }",
      errors: [{ data: { max: "1", score: "2" }, messageId: "tooComplex" }],
      options: limit(1),
    },
  ],
  valid: [
    {
      code: "function f(a) { if (a) { return 1 } return 0 }",
      options: limit(1),
    },
    {
      code: "function f(a, b) { switch (a) { case 1: return b; default: return 0 } }",
      options: limit(1),
    },
    "function f(a, b, c) { return a && b && c }",
    {
      code: "function f(items) { return items.filter(Boolean) }",
      options: limit(0),
    },
  ],
})
