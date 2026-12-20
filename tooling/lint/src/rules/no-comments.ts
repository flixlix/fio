import { defineRule } from "vite-plus/lint/plugins"

const allowed = [/^\s*@ts-expect-error\b/, /^\/\s*<reference\s/]

export const isAllowedComment = (value: string) =>
  allowed.some((pattern) => pattern.test(value))

export const noComments = defineRule({
  meta: {
    type: "suggestion",
    messages: {
      noComments:
        "Code comments are not allowed in fio. Delete it: name things so the code explains itself, and put the why in the commit message or PR description.",
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (isAllowedComment(comment.value)) continue
          context.report({ loc: comment.loc, messageId: "noComments" })
        }
      },
    }
  },
})
