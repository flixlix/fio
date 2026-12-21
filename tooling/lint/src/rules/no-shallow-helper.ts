import { defineRule } from "vite-plus/lint/plugins"
import type { ESTree } from "vite-plus/lint/plugins"

type Node = ESTree.Node

const maxLines = 3
const maxCallers = 1
const shallowStatements = new Set(["ExpressionStatement", "ReturnStatement"])

function bodyOf(statement: Node): Node | null {
  if (statement.type === "FunctionDeclaration") return statement.body
  if (
    statement.type !== "VariableDeclaration" ||
    statement.declarations.length !== 1
  ) {
    return null
  }
  const init = statement.declarations[0]?.init
  return init?.type === "ArrowFunctionExpression" ||
    init?.type === "FunctionExpression"
    ? init.body
    : null
}

function isOneShortStatement(body: Node | null): boolean {
  if (body === null) return false
  const statements = body.type === "BlockStatement" ? body.body : [body]
  return statements.every(
    (only) =>
      statements.length === 1 &&
      (body.type !== "BlockStatement" || shallowStatements.has(only.type)) &&
      only.loc.end.line - only.loc.start.line < maxLines
  )
}

export const noShallowHelper = defineRule({
  create(context) {
    return {
      Program(program): void {
        for (const statement of program.body) {
          const [variable] = isOneShortStatement(bodyOf(statement))
            ? context.sourceCode.getDeclaredVariables(statement)
            : []
          const callers = (variable?.references ?? []).filter(
            ({ identifier }) =>
              identifier.range[0] < statement.range[0] ||
              identifier.range[1] > statement.range[1]
          )
          if (
            variable &&
            !/^[A-Z]/u.test(variable.name) &&
            callers.length <= maxCallers
          ) {
            context.report({
              data: { name: variable.name },
              messageId: "inline",
              node: statement,
            })
          }
        }
      },
    }
  },
  meta: {
    messages: {
      inline:
        "{{name}} is a one-line helper with one caller: its name costs as much as its body. Inline it, name the value with a const if it needs a name, or use the library or language feature that already does this.",
    },
    type: "suggestion",
  },
})
