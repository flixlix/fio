import { definePlugin } from "vite-plus/lint/plugins"

import { cognitiveComplexityRule } from "./rules/cognitive-complexity.ts"
import { noComments } from "./rules/no-comments.ts"
import { noShallowHelper } from "./rules/no-shallow-helper.ts"
import { tailwindTokens } from "./rules/tailwind-tokens.ts"

export default definePlugin({
  meta: { name: "fio" },
  rules: {
    "cognitive-complexity": cognitiveComplexityRule,
    "no-comments": noComments,
    "no-shallow-helper": noShallowHelper,
    "tailwind-tokens": tailwindTokens,
  },
})
