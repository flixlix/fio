import { definePlugin } from "vite-plus/lint/plugins"

import { noComments } from "./rules/no-comments.ts"
import { tailwindTokens } from "./rules/tailwind-tokens.ts"

export default definePlugin({
  meta: { name: "fio" },
  rules: {
    "no-comments": noComments,
    "tailwind-tokens": tailwindTokens,
  },
})
