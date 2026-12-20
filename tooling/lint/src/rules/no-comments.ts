import { defineRule } from "vite-plus/lint/plugins"

const allowed = [/^\s*@ts-expect-error\b/u, /^\/\s*<reference\s/u]

export function isAllowedComment(value: string): boolean {
  return allowed.some((pattern) => pattern.test(value))
}

function isShebang(type: string): boolean {
  return type === "Shebang" || type === "Hashbang"
}

export const noComments = defineRule({
  create(context) {
    return {
      Program(): void {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!isShebang(comment.type) && !isAllowedComment(comment.value)) {
            context.report({ loc: comment.loc, messageId: "noComments" })
          }
        }
      },
    }
  },
  meta: {
    messages: {
      noComments:
        "Code comments are not allowed in fio. Delete it: name things so the code explains itself, and put the why in the commit message or PR description.",
    },
    type: "suggestion",
  },
})
