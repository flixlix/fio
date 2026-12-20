import { ruleTester } from "./rule-tester.ts"

import { noComments } from "./no-comments.ts"

ruleTester.run("no-comments", noComments, {
  valid: [
    "const answer = 42",
    'const url = "https://fio.app//double"',
    String.raw`const pattern = /a\/\/b/`,
    "// @ts-expect-error: the third-party types are wrong\nconst value: string = 1",
    '/// <reference types="vite/client" />\nexport {}',
    { code: "const a = <div>{`//`}</div>", filename: "view.tsx" },
    "#!/usr/bin/env node\nconst answer = 42",
  ],
  invalid: [
    {
      code: "// explains the next line\nconst answer = 42",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "/* block */ const answer = 42",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "/**\n * Docs\n */\nexport function f() {}",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "const answer = 42 // trailing",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "const view = <div>{/* jsx */}</div>",
      filename: "view.tsx",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// oxlint-disable-next-line no-console\nconsole.log(1)",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// @ts-ignore\nconst value: string = 1",
      errors: [{ messageId: "noComments" }],
    },
  ],
})
