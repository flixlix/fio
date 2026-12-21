import { ruleTester } from "./rule-tester.ts"

import { noShallowHelper } from "./no-shallow-helper.ts"

ruleTester.run("no-shallow-helper", noShallowHelper, {
  valid: [
    "function twice(n: number) { return n * 2 }\nexport const a = twice(1) + twice(2)",
    "function row(n: number) {\n  return {\n    n,\n    label: String(n),\n  }\n}\nexport const a = row(1)",
    "export function isRecord(value: unknown) { return typeof value === 'object' }",
    "function parse(text: string) { const value = JSON.parse(text)\n return value }\nexport const a = parse('1')",
    "function read(key: string) { try { return localStorage.getItem(key) } catch { return null } }\nexport const a = read('k')",
    "function each(list: number[]) { for (const n of list) console.log(n) }\nexport const a = each([1])",
    "const limit = 3\nexport const a = limit",
    {
      code: "function Row() { return <div /> }\nexport const a = <Row />",
      filename: "view.tsx",
    },
    "export const read = (key: string) => localStorage.getItem(key)",
  ],
  invalid: [
    {
      code: "const rowOf = (el: HTMLElement) => Number(el.dataset.row)\nexport const a = (x: HTMLElement) => rowOf(x) + 1",
      errors: [{ messageId: "inline" }],
    },
    {
      code: "function isOdd(n: number) { return n % 2 === 1 }\nexport const a = [1].filter(isOdd)",
      errors: [{ messageId: "inline" }],
    },
    {
      code: "const label = (n: number) => String(n)\nexport const a = label(1)",
      errors: [{ messageId: "inline" }],
    },
    {
      code: "function unused() { return 1 }\nexport const a = 1",
      errors: [{ messageId: "inline" }],
    },
    {
      code: "function walk(n: number): number { return n === 0 ? 0 : walk(n - 1) }\nexport const a = walk(2)",
      errors: [{ messageId: "inline" }],
    },
  ],
})
